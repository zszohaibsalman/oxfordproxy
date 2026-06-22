import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Edit3, Upload, CheckCircle, XCircle, ArrowLeft } from 'lucide-react';

interface Officer {
  id: string;
  name: string;
  designation: string;
  organization: string;
  signature_url: string | null;
  stamp_url: string | null;
  is_active: boolean;
  created_at: string;
}

interface OfficersManagementProps {
  onBack: () => void;
}

const OfficersManagement = ({ onBack }: OfficersManagementProps) => {
  const { toast } = useToast();
  const [officers, setOfficers] = useState<Officer[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newDesignation, setNewDesignation] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesignation, setEditDesignation] = useState('');
  const sigInputRef = useRef<HTMLInputElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);
  const [uploadingFor, setUploadingFor] = useState<{ id: string; type: 'signature' | 'stamp' } | null>(null);

  // Bulk import (single officer, all-in-one)
  const [importName, setImportName] = useState('');
  const [importDesignation, setImportDesignation] = useState('');
  const [importSigFile, setImportSigFile] = useState<File | null>(null);
  const [importStampFile, setImportStampFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);

  const uploadAsset = async (officerId: string, type: 'signature' | 'stamp', file: File) => {
    const ext = file.name.split('.').pop();
    const path = `${officerId}/${type}.${ext}`;
    const { error: upErr } = await supabase.storage.from('officer-assets').upload(path, file, { upsert: true });
    if (upErr) throw upErr;
    const { data: urlData } = supabase.storage.from('officer-assets').getPublicUrl(path);
    const field = type === 'signature' ? 'signature_url' : 'stamp_url';
    await (supabase.from('officers') as any).update({ [field]: urlData.publicUrl }).eq('id', officerId);
  };

  const importOfficer = async () => {
    if (!importName.trim() || !importDesignation.trim()) {
      toast({ title: 'Name and designation are required', variant: 'destructive' });
      return;
    }
    setImporting(true);
    try {
      const { data: created, error } = await (supabase.from('officers') as any)
        .insert({ name: importName.trim(), designation: importDesignation.trim() })
        .select()
        .single();
      if (error || !created) throw error || new Error('Insert failed');

      if (importSigFile) await uploadAsset(created.id, 'signature', importSigFile);
      if (importStampFile) await uploadAsset(created.id, 'stamp', importStampFile);

      toast({ title: 'Officer imported', description: `${created.name} is now available in all 4 letter editors.` });
      setImportName(''); setImportDesignation(''); setImportSigFile(null); setImportStampFile(null);
      fetchOfficers();
    } catch (e: any) {
      toast({ title: 'Import failed', description: e.message, variant: 'destructive' });
    } finally {
      setImporting(false);
    }
  };

  const fetchOfficers = async () => {
    const { data, error } = await (supabase.from('officers') as any).select('*').order('created_at', { ascending: true });
    if (!error && data) setOfficers(data);
    setLoading(false);
  };

  useEffect(() => { fetchOfficers(); }, []);

  const addOfficer = async () => {
    if (!newName.trim() || !newDesignation.trim()) {
      toast({ title: 'Please fill name and designation', variant: 'destructive' });
      return;
    }
    const { error } = await (supabase.from('officers') as any).insert({
      name: newName.trim(),
      designation: newDesignation.trim(),
    });
    if (error) {
      toast({ title: 'Error adding officer', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Officer added successfully' });
      setNewName('');
      setNewDesignation('');
      fetchOfficers();
    }
  };

  const toggleActive = async (id: string, currentActive: boolean) => {
    await (supabase.from('officers') as any).update({ is_active: !currentActive }).eq('id', id);
    toast({ title: currentActive ? 'Officer deactivated' : 'Officer activated' });
    fetchOfficers();
  };

  const removeOfficer = async (id: string) => {
    if (!confirm('Are you sure you want to remove this officer?')) return;
    await (supabase.from('officers') as any).delete().eq('id', id);
    toast({ title: 'Officer removed' });
    fetchOfficers();
  };

  const startEdit = (o: Officer) => {
    setEditingId(o.id);
    setEditName(o.name);
    setEditDesignation(o.designation);
  };

  const saveEdit = async () => {
    if (!editingId) return;
    await (supabase.from('officers') as any).update({ name: editName.trim(), designation: editDesignation.trim() }).eq('id', editingId);
    toast({ title: 'Officer updated' });
    setEditingId(null);
    fetchOfficers();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!uploadingFor || !e.target.files?.[0]) return;
    const file = e.target.files[0];
    const ext = file.name.split('.').pop();
    const path = `${uploadingFor.id}/${uploadingFor.type}.${ext}`;

    const { error: uploadError } = await supabase.storage.from('officer-assets').upload(path, file, { upsert: true });
    if (uploadError) {
      toast({ title: 'Upload failed', description: uploadError.message, variant: 'destructive' });
      return;
    }
    const { data: urlData } = supabase.storage.from('officer-assets').getPublicUrl(path);
    const updateField = uploadingFor.type === 'signature' ? 'signature_url' : 'stamp_url';
    await (supabase.from('officers') as any).update({ [updateField]: urlData.publicUrl }).eq('id', uploadingFor.id);
    toast({ title: `${uploadingFor.type === 'signature' ? 'Signature' : 'Stamp'} uploaded` });
    setUploadingFor(null);
    fetchOfficers();
  };

  const triggerUpload = (id: string, type: 'signature' | 'stamp') => {
    setUploadingFor({ id, type });
    setTimeout(() => {
      if (type === 'signature') sigInputRef.current?.click();
      else stampInputRef.current?.click();
    }, 50);
  };

  if (loading) return <p className="text-muted-foreground p-6">Loading officers...</p>;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6 animate-fadeIn">
      <input ref={sigInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
      <input ref={stampInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />

      <div className="flex items-center gap-3">
        <button onClick={onBack} className="text-primary hover:underline text-sm flex items-center gap-1">
          <ArrowLeft size={14} /> Back
        </button>
        <h2 className="text-xl font-bold text-foreground">Officers & Signatures</h2>
      </div>

      {/* Add New Officer */}
      <div className="border border-border rounded-lg p-5 bg-card space-y-4">
        <p className="font-semibold text-foreground">Add New Officer</p>
        <div className="flex gap-3 items-end">
          <div className="flex-1 space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Name</Label>
            <Input placeholder="e.g. John Smith" value={newName} onChange={e => setNewName(e.target.value)} />
          </div>
          <div className="flex-1 space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Designation</Label>
            <Input placeholder="e.g. Admission Officer" value={newDesignation} onChange={e => setNewDesignation(e.target.value)} />
          </div>
          <Button onClick={addOfficer} className="bg-green-600 hover:bg-green-700 text-white gap-1">
            <Plus size={14} /> Add Officer
          </Button>
        </div>
      </div>

      {/* Quick Import — all in one (name + designation + signature + stamp) */}
      <div className="border-2 border-dashed border-blue-300 rounded-lg p-5 bg-blue-50/40 dark:bg-blue-950/10 space-y-4">
        <div className="flex items-center justify-between">
          <p className="font-semibold text-foreground flex items-center gap-2">
            <Upload size={16} className="text-blue-600" /> Quick Import Officer
          </p>
          <span className="text-[10px] text-muted-foreground">Auto-links to all 4 letter editors</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Name *</Label>
            <Input placeholder="e.g. Dr. Jane Doe" value={importName} onChange={e => setImportName(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Designation *</Label>
            <Input placeholder="e.g. Registrar" value={importDesignation} onChange={e => setImportDesignation(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Signature Image</Label>
            <Input type="file" accept="image/*" onChange={e => setImportSigFile(e.target.files?.[0] || null)} />
            {importSigFile && <p className="text-[10px] text-green-600 truncate">✓ {importSigFile.name}</p>}
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Stamp Image</Label>
            <Input type="file" accept="image/*" onChange={e => setImportStampFile(e.target.files?.[0] || null)} />
            {importStampFile && <p className="text-[10px] text-green-600 truncate">✓ {importStampFile.name}</p>}
          </div>
        </div>
        <Button onClick={importOfficer} disabled={importing} className="bg-blue-600 hover:bg-blue-700 text-white gap-1 w-full md:w-auto">
          <Upload size={14} /> {importing ? 'Importing…' : 'Import Officer with Signature & Stamp'}
        </Button>
      </div>

      {/* Officer List */}
      <div className="space-y-3">
        {officers.length === 0 && <p className="text-muted-foreground text-sm text-center py-8">No officers added yet.</p>}
        {officers.map(o => (
          <div key={o.id} className="border border-border rounded-lg p-4 bg-card">
            {editingId === o.id ? (
              <div className="flex gap-3 items-end mb-3">
                <div className="flex-1 space-y-1">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Name</Label>
                  <Input value={editName} onChange={e => setEditName(e.target.value)} />
                </div>
                <div className="flex-1 space-y-1">
                  <Label className="text-[10px] uppercase font-bold text-muted-foreground">Designation</Label>
                  <Input value={editDesignation} onChange={e => setEditDesignation(e.target.value)} />
                </div>
                <Button size="sm" onClick={saveEdit} className="bg-green-600 hover:bg-green-700 text-white">Save</Button>
                <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
              </div>
            ) : (
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${o.is_active ? 'bg-green-500' : 'bg-gray-400'}`} />
                  <div>
                    <p className="font-bold text-foreground">{o.name}</p>
                    <p className="text-sm text-muted-foreground">{o.designation}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => toggleActive(o.id, o.is_active)}
                    className={o.is_active ? 'text-yellow-600 border-yellow-300' : 'text-green-600 border-green-300'}>
                    {o.is_active ? 'Deactivate' : 'Activate'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => startEdit(o)} className="text-blue-600 border-blue-300">
                    Edit
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => removeOfficer(o.id)} className="text-red-600 border-red-300">
                    Remove
                  </Button>
                </div>
              </div>
            )}

            {/* Signature & Stamp status */}
            <div className="flex items-center gap-4 text-xs border-t border-border pt-3">
              <div className="flex items-center gap-1">
                {o.signature_url ? (
                  <span className="text-green-600 flex items-center gap-1"><CheckCircle size={12} /> Signature uploaded</span>
                ) : (
                  <span className="text-muted-foreground flex items-center gap-1"><XCircle size={12} /> No signature</span>
                )}
                <Button size="sm" variant="ghost" className="h-6 text-[10px] ml-1" onClick={() => triggerUpload(o.id, 'signature')}>
                  <Upload size={10} className="mr-1" /> {o.signature_url ? 'Replace' : 'Upload'}
                </Button>
              </div>
              <div className="flex items-center gap-1">
                {o.stamp_url ? (
                  <span className="text-green-600 flex items-center gap-1"><CheckCircle size={12} /> Stamp uploaded</span>
                ) : (
                  <span className="text-muted-foreground flex items-center gap-1"><XCircle size={12} /> No stamp</span>
                )}
                <Button size="sm" variant="ghost" className="h-6 text-[10px] ml-1" onClick={() => triggerUpload(o.id, 'stamp')}>
                  <Upload size={10} className="mr-1" /> {o.stamp_url ? 'Replace' : 'Upload'}
                </Button>
              </div>
              <span className="text-muted-foreground ml-auto">ID: {o.id.slice(0, 7)}</span>
            </div>

            {/* Preview uploaded images */}
            {(o.signature_url || o.stamp_url) && (
              <div className="flex gap-4 mt-3 border-t border-border pt-3">
                {o.signature_url && (
                  <div className="space-y-1">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold">Signature</p>
                    <img src={o.signature_url} alt="Signature" className="h-12 object-contain border border-border rounded p-1 bg-white" />
                  </div>
                )}
                {o.stamp_url && (
                  <div className="space-y-1">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold">Stamp</p>
                    <img src={o.stamp_url} alt="Stamp" className="h-12 object-contain border border-border rounded p-1 bg-white" />
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default OfficersManagement;
