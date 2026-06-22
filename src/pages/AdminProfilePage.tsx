import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shield, Camera, Loader2, Save, ArrowLeft } from 'lucide-react';

const FIELDS: { key: string; label: string; type?: string }[] = [
  { key: 'first_name', label: 'First Name' },
  { key: 'last_name', label: 'Last Name' },
  { key: 'father_name', label: "Father's Name" },
  { key: 'mother_name', label: "Mother's Name" },
  { key: 'phone', label: 'Phone' },
  { key: 'date_of_birth', label: 'Date of Birth', type: 'date' },
  { key: 'gender', label: 'Gender' },
  { key: 'marital_status', label: 'Marital Status' },
  { key: 'children', label: 'Children' },
  { key: 'last_qualification', label: 'Last Qualification' },
  { key: 'address', label: 'Residential Address' },
  { key: 'postal_code', label: 'Postal Code' },
  { key: 'nationality', label: 'Nationality' },
  { key: 'country', label: 'Country' },
  { key: 'blood_group', label: 'Blood Group' },
  { key: 'religion', label: 'Religion' },
  { key: 'passport_number', label: 'Passport Number' },
];

export default function AdminProfilePage() {
  const { user, profile, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [picUrl, setPicUrl] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) navigate('/auth');
    else if (!isAdmin) navigate('/dashboard');
  }, [user, isAdmin, loading, navigate]);

  useEffect(() => {
    if (!profile) return;
    const v: Record<string, string> = {};
    FIELDS.forEach(f => { v[f.key] = (profile as any)[f.key] || ''; });
    setValues(v);
    const raw = (profile as any).profile_picture_url || '';
    if (!raw) setPicUrl(null);
    else if (raw.startsWith('http')) setPicUrl(raw);
    else {
      const { data } = supabase.storage.from('profile-pictures').getPublicUrl(raw);
      setPicUrl(data?.publicUrl || null);
    }
  }, [profile]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const payload: Record<string, any> = {};
    FIELDS.forEach(f => {
      const val = values[f.key];
      if (f.type === 'date') payload[f.key] = val || null;
      else payload[f.key] = val || '';
    });
    const { error } = await supabase.from('profiles').update(payload).eq('user_id', user.id);
    setSaving(false);
    if (error) toast({ title: 'Update failed', description: error.message, variant: 'destructive' });
    else { toast({ title: 'Profile updated' }); setTimeout(() => window.location.reload(), 800); }
  };

  const handlePicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    const ext = file.name.split('.').pop();
    const filePath = `${user.id}/avatar.${ext}`;
    const { error: upErr } = await supabase.storage.from('profile-pictures').upload(filePath, file, { upsert: true });
    if (upErr) {
      toast({ title: 'Upload failed', description: upErr.message, variant: 'destructive' });
    } else {
      await supabase.from('profiles').update({ profile_picture_url: filePath }).eq('user_id', user.id);
      toast({ title: 'Picture updated' });
      setTimeout(() => window.location.reload(), 600);
    }
    setUploading(false);
  };

  if (loading || !user) return <div className="p-8 text-center text-muted-foreground">Loading…</div>;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/admin')} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft size={16} /> Back to Admin Dashboard
        </button>
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-amber-500/10 via-primary/10 to-amber-500/10 px-6 py-8 flex items-center gap-6 border-b border-border">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 to-primary flex items-center justify-center overflow-hidden shadow-lg ring-4 ring-background">
              {picUrl ? (
                <img src={picUrl} alt="Admin" className="w-full h-full object-cover" />
              ) : (
                <Shield size={42} className="text-white" />
              )}
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="absolute -bottom-1 -right-1 bg-primary text-primary-foreground rounded-full p-2 shadow-md hover:scale-105 transition disabled:opacity-50"
              title="Change picture"
            >
              {uploading ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePicUpload} className="hidden" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">{`${values.first_name || ''} ${values.last_name || ''}`.trim() || 'Administrator'}</h1>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-700 dark:text-amber-300">
                <Shield size={10} /> Admin
              </span>
            </div>
            <p className="text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Personal Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {FIELDS.map(f => (
              <div key={f.key}>
                <Label className="text-xs font-semibold">{f.label}</Label>
                <Input
                  type={f.type || 'text'}
                  value={values[f.key] || ''}
                  onChange={e => setValues(v => ({ ...v, [f.key]: e.target.value }))}
                  className="mt-1"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-4 border-t border-border">
            <Button onClick={handleSave} disabled={saving} className="gap-2">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? 'Saving…' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
