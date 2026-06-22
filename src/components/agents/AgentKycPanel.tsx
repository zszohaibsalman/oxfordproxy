import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import {
  Upload, FileText, CheckCircle2, Loader2, Eye, Download,
  Trash2, ShieldCheck, AlertCircle, Lock,
} from 'lucide-react';
import { notifyAgentPhaseCompleted } from '@/utils/agentNotifications';
import PhaseNoteBox from './PhaseNoteBox';


export interface KycDocSpec {
  key: string;
  label: string;
  description: string;
  required: boolean;
}

export const KYC_DOC_SPECS: KycDocSpec[] = [
  { key: 'incorporation',   label: 'Certificate of Incorporation',     description: 'Official company registration / incorporation document.', required: true },
  { key: 'director_id',     label: 'Director — Passport / National ID', description: 'Government-issued photo ID of the appointed Director.', required: true },
  { key: 'ceo_id',          label: 'CEO — Passport / National ID',      description: 'Government-issued photo ID of the CEO / Managing Officer.', required: true },
  { key: 'tax_document',    label: 'Tax Registration Document',         description: 'Most recent tax registration / VAT / business tax certificate.', required: true },
  { key: 'officer_photo',   label: 'Authorised Officer Photo',          description: 'Recent professional photograph of the authorised officer (JPG/PNG).', required: true },
  { key: 'contact_details', label: 'Official Contact Details Letter',   description: 'Signed letter on company letterhead listing all official contact details.', required: true },
];

interface StoredDoc {
  path: string;
  name: string;
  size?: number;
  uploaded_at?: string;
}

const isAllSubmitted = (docs: Record<string, StoredDoc>) =>
  KYC_DOC_SPECS.filter(s => s.required).every(s => !!docs?.[s.key]?.path);

const fmtSize = (b?: number) => {
  if (!b) return '';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
};

interface Props {
  app: any;
  mode: 'agent' | 'admin';
  onChange?: () => void;
}

const BUCKET = 'agent-kyc-documents';

const AgentKycPanel = ({ app, mode, onChange }: Props) => {
  const { toast } = useToast();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const docs: Record<string, StoredDoc> = (app?.kyc_documents as any) || {};
  const submitted = !!app?.kyc_submitted_at;
  const allDone = isAllSubmitted(docs);

  const ownerFolder = (mode === 'agent') ? null : (app.user_id || null);

  const handleUpload = async (specKey: string, file: File) => {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast({ title: 'File too large', description: 'Max 15 MB per file.', variant: 'destructive' });
      return;
    }
    setBusyKey(specKey);

    // Folder must be auth.uid() to satisfy storage RLS
    const { data: session } = await supabase.auth.getSession();
    const uid = session?.session?.user?.id;
    if (!uid) {
      setBusyKey(null);
      toast({ title: 'Not signed in', variant: 'destructive' });
      return;
    }
    const ext = file.name.split('.').pop() || 'bin';
    const path = `${uid}/${specKey}-${Date.now()}.${ext}`;

    const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, {
      upsert: false, contentType: file.type || undefined,
    });
    if (upErr) {
      setBusyKey(null);
      toast({ title: 'Upload failed', description: upErr.message, variant: 'destructive' });
      return;
    }

    // Remove the old file if present
    const prev = docs[specKey];
    if (prev?.path) {
      await supabase.storage.from(BUCKET).remove([prev.path]);
    }

    const next = {
      ...docs,
      [specKey]: { path, name: file.name, size: file.size, uploaded_at: new Date().toISOString() },
    };
    const { error: updErr } = await (supabase.from('agent_applications')
      .update({ kyc_documents: next }).eq('id', app.id) as any);

    setBusyKey(null);
    if (updErr) toast({ title: 'Failed to save', description: updErr.message, variant: 'destructive' });
    else { toast({ title: 'Uploaded' }); onChange?.(); }
  };

  const handleRemove = async (specKey: string) => {
    const d = docs[specKey];
    if (!d) return;
    if (!confirm(`Remove "${d.name}"?`)) return;
    setBusyKey(specKey);
    await supabase.storage.from(BUCKET).remove([d.path]);
    const next = { ...docs };
    delete next[specKey];
    const { error } = await (supabase.from('agent_applications')
      .update({ kyc_documents: next }).eq('id', app.id) as any);
    setBusyKey(null);
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else { toast({ title: 'Removed' }); onChange?.(); }
  };

  const openSigned = async (path: string, download = false) => {
    const { data, error } = await supabase.storage.from(BUCKET)
      .createSignedUrl(path, 60 * 10, download ? { download: true } : undefined);
    if (error || !data?.signedUrl) {
      toast({ title: 'Cannot open file', description: error?.message, variant: 'destructive' });
      return;
    }
    window.open(data.signedUrl, '_blank', 'noopener');
  };

  const submitForReview = async () => {
    if (!allDone) {
      toast({ title: 'All required documents must be uploaded first', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    const { error } = await (supabase.from('agent_applications')
      .update({ kyc_submitted_at: new Date().toISOString() }).eq('id', app.id) as any);
    setSubmitting(false);
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else { toast({ title: '✓ KYC submitted for review' }); onChange?.(); }
  };

  const adminMarkVerified = async () => {
    setSubmitting(true);
    const { error } = await (supabase.from('agent_applications')
      .update({ kyc_submitted_at: app.kyc_submitted_at || new Date().toISOString() }).eq('id', app.id) as any);
    setSubmitting(false);
    if (error) toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    else {
      toast({ title: 'KYC confirmed' });
      notifyAgentPhaseCompleted('KYC Documents', app.email, app.contact_person);
      onChange?.();
    }
  };


  return (
    <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Phase 2 — KYC Documents</p>
          <h3 className="text-base sm:text-lg font-bold text-foreground mt-0.5">
            {mode === 'agent' ? 'Upload your KYC documents' : 'KYC document review'}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {mode === 'agent'
              ? 'All documents are encrypted, private, and visible only to OSCT administration.'
              : `Submitted by ${app.contact_person} · ${app.company_name}`}
          </p>
        </div>
        {submitted && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold uppercase tracking-wide">
            <CheckCircle2 size={11} /> Submitted
          </span>
        )}
      </div>

      <div className="space-y-2">
        {KYC_DOC_SPECS.map(spec => {
          const doc = docs[spec.key];
          const busy = busyKey === spec.key;
          const lockedForAgent = mode === 'agent' && submitted;
          return (
            <div key={spec.key} className="border border-border rounded-lg p-3 bg-muted/20">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    {doc ? <CheckCircle2 size={14} className="text-emerald-500" /> : <AlertCircle size={14} className="text-amber-500" />}
                    {spec.label}
                    {spec.required && <span className="text-[10px] text-rose-500 font-bold">*</span>}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{spec.description}</p>
                  {doc && (
                    <p className="text-[11px] text-muted-foreground mt-1 truncate flex items-center gap-1.5">
                      <FileText size={11} className="shrink-0" />
                      <span className="truncate">{doc.name}</span>
                      {doc.size ? <span className="opacity-70">· {fmtSize(doc.size)}</span> : null}
                    </p>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
                  {doc && (
                    <>
                      <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => openSigned(doc.path, false)}>
                        <Eye size={12} className="mr-1" /> View
                      </Button>
                      <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => openSigned(doc.path, true)}>
                        <Download size={12} className="mr-1" /> Download
                      </Button>
                    </>
                  )}
                  {mode === 'agent' && !lockedForAgent && (
                    <>
                      <label className="inline-flex items-center justify-center gap-1 h-8 px-3 text-xs font-medium rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground cursor-pointer">
                        {busy ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                        <span>{doc ? 'Replace' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          className="hidden"
                          disabled={busy}
                          onChange={e => {
                            const f = e.target.files?.[0];
                            if (f) handleUpload(spec.key, f);
                            e.currentTarget.value = '';
                          }}
                        />
                      </label>
                      {doc && (
                        <Button size="sm" variant="ghost" className="h-8 text-xs text-rose-600 hover:text-rose-700"
                          disabled={busy} onClick={() => handleRemove(spec.key)}>
                          <Trash2 size={12} />
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {mode === 'agent' && (
        <div className="bg-muted/40 border border-border rounded-lg p-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            {submitted
              ? <><Lock size={12} /> Locked — awaiting admin review. Contact admin to amend.</>
              : allDone
                ? <><ShieldCheck size={12} className="text-emerald-500" /> All required documents uploaded.</>
                : <><AlertCircle size={12} className="text-amber-500" /> Upload every required document to enable submission.</>}
          </p>
          <Button onClick={submitForReview} disabled={!allDone || submitted || submitting}>
            {submitting ? 'Submitting…' : submitted ? 'Submitted' : 'Submit for Review'}
          </Button>
        </div>
      )}

      {mode === 'admin' && (
        <div className="bg-muted/40 border border-border rounded-lg p-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <p className="text-xs text-muted-foreground">
            {submitted
              ? <>Agent submitted KYC on <span className="font-semibold text-foreground">{new Date(app.kyc_submitted_at).toLocaleString()}</span>.</>
              : <>Agent has <span className="font-semibold text-foreground">not yet submitted</span> KYC.</>}
          </p>
          {!submitted && allDone && (
            <Button size="sm" variant="outline" onClick={adminMarkVerified} disabled={submitting}>
              <CheckCircle2 size={12} className="mr-1" /> Mark KYC as Submitted
            </Button>
          )}
        </div>
      )}

      <PhaseNoteBox
        agentApplicationId={app.id}
        phaseIdentifier="kyc"
        mode={mode as 'admin' | 'agent'}
        phaseLabel="KYC Documents"
      />
    </div>
  );
};

export default AgentKycPanel;
