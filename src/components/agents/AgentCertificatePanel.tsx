import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Award, Download, ExternalLink, Loader2, RefreshCw, ShieldCheck, Sparkles, Lock } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { notifyAgentPhaseCompleted } from '@/utils/agentNotifications';
import oxfordLogo from '@/assets/oxford-logo.png';
import { QRCodeCanvas } from 'qrcode.react';
import { SECRECY_OVERLAY_STYLE } from '@/utils/letterDocument';
import PhaseNoteBox from './PhaseNoteBox';
import CertificateMarkup from './CertificateMarkup';


/**
 * Phase 4 — Certification & ID Generation
 *
 * Admin: "Activate & Generate ID" — confirms the OSCT-AGNT- ID (from the DB sequence
 * default already set on agent_applications.agent_code), renders the official
 * partnership certificate to A4 PDF, uploads it to the `agent-certificates`
 * public storage bucket, and stores the public URL on the row.
 *
 * Agent: view/download the issued certificate once Phase 4 is complete.
 */

interface Props {
  app: any;
  mode: 'admin' | 'agent';
  onChange?: () => void;
}

const CERT_BUCKET = 'agent-certificates';

const formatDatabaseRejection = (error: any, action: string) => {
  const code = error?.code || 'NO_CODE';
  const message = error?.message || String(error || 'Unknown database rejection');
  const details = error?.details ? `\nDetails: ${error.details}` : '';
  const hint = error?.hint ? `\nHint: ${error.hint}` : '';
  return `${action} rejected by database.\nCode: ${code}\nMessage: ${message}${details}${hint}`;
};

const AgentCertificatePanel = ({ app, mode, onChange }: Props) => {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [syncedAgentCode, setSyncedAgentCode] = useState<string | null>(app?.agent_code || null);
  const ref = useRef<HTMLDivElement>(null);
  


  const agreementSigned = !!app?.agreement_signed_at;

  // Self-healing: ensure the row's agent_code column matches the displayed/calculated code.
  // If the DB row is missing agent_code (or doesn't carry the OSCT-AGNT- prefix), silently sync it
  // so the public /verify/:code lookup always succeeds.
  useEffect(() => {
    const sync = async () => {
      if (!app?.id) return;
      try {
        const { data: row } = await (supabase
          .from('agent_applications')
          .select('agent_code')
          .eq('id', app.id)
          .maybeSingle() as any);

        const dbCode: string | null = row?.agent_code ?? null;
        const propCode: string | null = app?.agent_code ?? null;
        const valid = (c: string | null) => !!c && /^OSCT-AGNT-/i.test(c.trim());

        let target: string | null = null;
        if (valid(propCode) && propCode!.trim() !== (dbCode || '').trim()) {
          target = propCode!.trim();
        } else if (!valid(dbCode) && valid(propCode)) {
          target = propCode!.trim();
        }

        if (target) {
          await (supabase
            .from('agent_applications')
            .update({ agent_code: target })
            .eq('id', app.id) as any);
          // Silent local self-heal — do NOT call onChange() here; that would
          // trigger a parent refetch and collapse the admin's expanded panels.
        }
      } catch {
        /* silent self-heal */
      }
    };
    sync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app?.id, app?.agent_code]);

  const [localCertUrl, setLocalCertUrl] = useState<string | null>(app?.certificate_url || null);

  // Keep local cert URL in sync when parent app prop changes
  useEffect(() => {
    if (app?.certificate_url) setLocalCertUrl(app.certificate_url);
  }, [app?.certificate_url]);

  const issued = !!localCertUrl && !localCertUrl.startsWith('pending://');

  const generate = async (e?: React.MouseEvent<HTMLButtonElement>) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (busy) return; // hard-block double clicks
    setBusy(true);
    try {
      // ───────────────────────────────────────────────────────────────
      // STEP 1 — Resolve & SAVE the agent_code to the database FIRST.
      // Nothing else runs until Supabase confirms the write.
      // ───────────────────────────────────────────────────────────────
      const agentId = app?.id;
      if (!agentId) throw new Error('Missing agent application ID.');

      let agentCode: string | null = (syncedAgentCode || app?.agent_code || '').trim().toUpperCase() || null;

      if (!agentCode || !/^OSCT-AGNT-\d+$/i.test(agentCode)) {
        const { data: ensuredCode, error: ensureError } = await (supabase as any).rpc(
          'ensure_agent_application_agent_code',
          { _application_id: agentId, _preferred_code: agentCode }
        );
        if (ensureError) {
          window.alert('Admin Write Failed: ' + ensureError.message + (ensureError.code ? ` (${ensureError.code})` : ''));
          return;
        }
        agentCode = String(ensuredCode || '').trim().toUpperCase() || null;
      }

      if (!agentCode || !/^OSCT-AGNT-\d+$/i.test(agentCode)) {
        window.alert('Admin Write Failed: No valid OSCT-AGNT agent code could be resolved for this application.');
        return;
      }

      const { data: confirmedWrite, error: updateError } = await (supabase
        .from('agent_applications')
        .update({ agent_code: agentCode })
        .eq('id', agentId)
        .select('agent_code')
        .single() as any);

      if (updateError) {
        window.alert('Admin Write Failed: ' + updateError.message + (updateError.code ? ` (${updateError.code})` : ''));
        return;
      }

      agentCode = String(confirmedWrite?.agent_code || agentCode).trim().toUpperCase();

      // ───────────────────────────────────────────────────────────────
      // STEP 2 — Force the certificate DOM to re-render with the
      // freshly confirmed agent_code (QR + ID badge) before capture.
      // ───────────────────────────────────────────────────────────────
      setSyncedAgentCode(agentCode);
      // Yield two animation frames + a tick so React commits & QR canvas paints.
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 60)))
      );
      if (!ref.current) throw new Error('Certificate canvas is not mounted.');

      // ───────────────────────────────────────────────────────────────
      // STEP 3 — Capture the canvas → A4 PDF.
      // ───────────────────────────────────────────────────────────────
      const canvas = await html2canvas(ref.current, {
        scale: 3,
        backgroundColor: '#ffffff',
        useCORS: true,
        letterRendering: true,
        scrollY: 0,
        width: 794,
        height: 1123,
        windowWidth: 794,
        windowHeight: 1123,
        logging: false,
      } as any);
      const imgData = canvas.toDataURL('image/jpeg', 1.0);
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      const pdfBlob = pdf.output('blob');

      // ───────────────────────────────────────────────────────────────
      // STEP 4 — Upload PDF, then persist its public URL on the row.
      // ───────────────────────────────────────────────────────────────
      const safeCode = agentCode.replace(/[^a-zA-Z0-9_-]/g, '_');
      const path = `${safeCode}/partnership-certificate-${Date.now()}.pdf`;
      const { error: upErr } = await supabase.storage
        .from(CERT_BUCKET)
        .upload(path, pdfBlob, { contentType: 'application/pdf', upsert: true });
      if (upErr) throw new Error('Storage upload failed: ' + upErr.message);

      const { data: pub } = supabase.storage.from(CERT_BUCKET).getPublicUrl(path);
      const publicUrl = pub?.publicUrl;
      if (!publicUrl) throw new Error('Could not resolve public URL for uploaded certificate.');

      const { error: urlErr } = await (supabase
        .from('agent_applications')
        .update({ certificate_url: publicUrl, agent_code: agentCode })
        .eq('id', app.id) as any);
      if (urlErr) {
        const rejection = formatDatabaseRejection(urlErr, 'Certificate URL save');
        window.alert(`Administrative database alert:\n\n${rejection}`);
        throw new Error(rejection);
      }

      // Silent local update — no parent refetch, no page refresh.
      // The certificate URL is overwritten in local state so the view
      // updates in-place without collapsing any expanded panels.
      setLocalCertUrl(publicUrl);

      toast({ title: '✓ Certificate issued', description: `Agent ID ${agentCode} activated and certificate uploaded.` });
      notifyAgentPhaseCompleted('Agent ID & Certification', app.email, app.contact_person);
    } catch (e: any) {
      toast({ title: 'Certificate generation failed', description: e?.message || String(e), variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  };


  // ---------- AGENT VIEW ----------
  if (mode === 'agent') {
    if (!issued) {
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Lock size={14} /> Awaiting Certification</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Your signed agreement has been received. The OSCT admissions office will activate your Agent ID
              and issue your official Partnership Certificate shortly. You'll be able to download it from this
              screen as soon as it's ready.
            </p>
            <PhaseNoteBox agentApplicationId={app.id} phaseIdentifier="certification" mode={mode} phaseLabel="Certification & ID" />
          </CardContent>
        </Card>
      );
    }
    return (
      <Card className="border-amber-300/60">
        <CardHeader className="pb-3 border-b border-border">
          <CardTitle className="text-sm flex items-center gap-2">
            <Award size={14} className="text-amber-600" />
            Official Partnership Certificate — Issued
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 space-y-3">
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-lg p-4 text-amber-100 flex items-center gap-3">
            <Award size={36} className="text-amber-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-widest text-amber-400/80 font-bold">Agent ID</p>
              <p className="font-mono text-lg font-bold text-amber-200 truncate">{app.agent_code}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline" type="button">
              <a href={localCertUrl || '#'} target="_blank" rel="noreferrer"><ExternalLink size={12} className="mr-1" /> View</a>
            </Button>
            <Button asChild size="sm" type="button">
              <a href={localCertUrl || '#'} download={`OSCT-Partnership-Certificate-${app.agent_code}.pdf`}>
                <Download size={12} className="mr-1" /> Download PDF
              </a>
            </Button>
          </div>
          <PhaseNoteBox agentApplicationId={app.id} phaseIdentifier="certification" mode={mode} phaseLabel="Certification & ID" />
        </CardContent>
      </Card>
    );
  }

  // ---------- ADMIN VIEW ----------
  return (
    <>
      {/* Off-screen rendering target for html2canvas */}
      <div style={{ position: 'fixed', top: 0, left: '-10000px', width: '794px', height: '1123px', overflow: 'hidden', pointerEvents: 'none' }}>
        <div ref={ref} style={{ width: '794px', minHeight: '1123px', height: '1123px', overflow: 'hidden', background: '#ffffff' }}>
          <CertificateMarkup app={{ ...app, agent_code: syncedAgentCode || app?.agent_code }} />
        </div>
      </div>

      <Card className="border-amber-300/60">
        <CardHeader className="pb-3 border-b border-border">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Award size={14} className="text-amber-600" />
              Certification & ID — Phase 4
            </CardTitle>
            {issued ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase">
                <ShieldCheck size={10} /> Issued
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold uppercase">
                Pending Activation
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-4 space-y-3">
          {!agreementSigned && (
            <div className="rounded-lg border border-dashed border-border bg-muted/30 p-3 text-xs text-muted-foreground flex items-center gap-2">
              <Lock size={12} /> Phase 3 (Letter of Agreement) must be signed by the agent before activation.
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border bg-card p-3">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Assigned Agent ID</p>
              <p className="text-sm font-mono font-bold text-foreground mt-1 truncate">
                {app.agent_code || <span className="text-muted-foreground italic">Will be assigned on activation</span>}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-card p-3">
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Company</p>
              <p className="text-sm font-bold text-foreground mt-1 truncate">{app.company_name}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
            {!issued && (
              <Button
                type="button"
                size="sm"
                onClick={(e) => generate(e)}
                disabled={busy || !agreementSigned}
                className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white"
              >
                {busy ? <Loader2 size={12} className="mr-1 animate-spin" /> : <Sparkles size={12} className="mr-1" />}
                Activate & Generate ID
              </Button>
            )}
            {issued && (
              <>
                <Button asChild size="sm" variant="outline" type="button">
                  <a href={localCertUrl || '#'} target="_blank" rel="noreferrer">
                    <ExternalLink size={12} className="mr-1" /> View Certificate
                  </a>
                </Button>
                <Button asChild size="sm" type="button">
                  <a href={localCertUrl || '#'} download={`OSCT-Partnership-Certificate-${app.agent_code}.pdf`}>
                    <Download size={12} className="mr-1" /> Download
                  </a>
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={(e) => generate(e)} disabled={busy}>
                  {busy ? <Loader2 size={12} className="mr-1 animate-spin" /> : <RefreshCw size={12} className="mr-1" />}
                  {busy ? 'Regenerating…' : 'Regenerate'}
                </Button>
              </>
            )}
          </div>
          <PhaseNoteBox agentApplicationId={app.id} phaseIdentifier="certification" mode={mode} phaseLabel="Certification & ID" />
        </CardContent>
      </Card>
    </>
  );
};

export default AgentCertificatePanel;
