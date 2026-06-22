import { useMemo, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileSignature, Send, CheckCircle2, Lock, Pencil, Eye, ShieldCheck, Loader2, Mail, Globe, Phone, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { notifyAgentPhaseCompleted } from '@/utils/agentNotifications';
import oxfordLogo from '@/assets/oxford-logo.png';
import { SECRECY_OVERLAY_STYLE, A4_WIDTH_PX } from '@/utils/letterDocument';
import PhaseNoteBox from './PhaseNoteBox';

const NAVY = '#0A1D37';
const GOLD = '#C5A059';
const IVORY = '#FDFDFB';
const SERIF_DOC = "'Playfair Display', Georgia, 'Times New Roman', serif";
const SANS_DOC = "'Inter', 'Montserrat', -apple-system, BlinkMacSystemFont, sans-serif";

const LetterheadBlock = () => (
  <div
    className="relative -mx-4 -mt-4 mb-4 px-8 py-8"
    style={{ background: IVORY, borderBottom: `2px solid ${NAVY}`, boxShadow: `inset 0 -4px 0 ${GOLD}` }}
  >
    <div className="relative flex flex-col items-center justify-center gap-4 text-center" style={{ zIndex: 1 }}>
      <img
        src={oxfordLogo}
        alt="Oxford Skills Center Logo"
        className="w-32 h-32 object-contain flex-shrink-0 drop-shadow-sm"
      />
      <div className="min-w-0">
        <h1
          className="text-3xl md:text-4xl leading-tight"
          style={{ fontFamily: SERIF_DOC, color: NAVY, fontWeight: 800, letterSpacing: '4px', textTransform: 'uppercase' }}
        >
          Oxford Skills Center
        </h1>
        <p
          className="text-lg md:text-xl leading-tight mt-2"
          style={{ fontFamily: SANS_DOC, color: NAVY, fontWeight: 600, letterSpacing: '6px', textTransform: 'uppercase' }}
        >
          of Technology Ltd
        </p>
        <div
          className="mx-auto mt-3"
          style={{ width: '180px', height: '2px', background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)` }}
        />
        <div className="mt-4 space-y-1.5 text-xs" style={{ fontFamily: SANS_DOC, color: NAVY }}>
          <div className="flex items-center justify-center gap-2">
            <Mail size={12} style={{ color: GOLD }} />
            <span>admissions@oxfordskillscenter.co.uk</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <Globe size={12} style={{ color: GOLD }} />
            <span>www.oxfordskillscenter.co.uk</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <Phone size={12} style={{ color: GOLD }} />
            <span>+44 7782 274482</span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Wraps the rendered letter body with the shared tamper-evident secrecy
// background and ensures content sits above the overlay.
const LetterSurface = ({ children }: { children: React.ReactNode }) => (
  <div
    className="relative max-h-[60vh] overflow-y-auto rounded-lg border border-border p-4"
    style={{ background: '#ffffff' }}
  >
    <div style={SECRECY_OVERLAY_STYLE} aria-hidden="true" />
    <div className="relative" style={{ zIndex: 1 }}>
      {children}
    </div>
  </div>
);


/**
 * Phase 3 — Letter of Agreement
 * Admin: generate / edit a rich-text agreement and send it to the agent.
 * Agent: read the agreement in-app and digitally sign with one click.
 *
 * Uses existing columns on agent_applications:
 *  - agreement_content (text)
 *  - agreement_sent_at (timestamptz)
 *  - agreement_signed_at (timestamptz)
 *  - agreement_signed_ip (text)
 */

const DEFAULT_AGREEMENT = (app: any) => `# Letter of Agreement
## Authorised Recruitment Partner — Oxford Skills Center of Technology Ltd

**Partner:** ${app?.company_name || '[Company Name]'}
**Contact:** ${app?.contact_person || '[Contact Person]'}
**Country:** ${app?.country || '[Country]'}
**Agent ID:** ${app?.agent_code || '[To be issued upon certification]'}
**Date Issued:** ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}

---

## 1. Appointment
Oxford Skills Center of Technology ("OSCT") hereby appoints the above named Partner as an **Authorised Recruitment Agent** for the recruitment of international students into OSCT's certificate, diploma, undergraduate, postgraduate, and professional programmes.

## 2. Minimum Performance Target
The Partner agrees to a minimum recruitment target of **fifty (50) enrolled students per academic semester**. Performance is measured by students who have (i) paid full fees, (ii) safely arrived at the institute, and (iii) completed biometric verification and official enrolment.

## 3. Standard Commission Structure
- **Certificate & Diploma programmes:** 10% of paid tuition per enrolled student.
- **Undergraduate (Bachelor) programmes:** 12% of paid tuition per enrolled student.
- **Postgraduate (Master & PhD) programmes:** 15% of paid tuition per enrolled student.

## 4. Elevated Incentives — Medical & Nursing Programmes
Recognising the strategic priority of clinical recruitment, the Partner shall receive an **elevated commission of 20% of paid tuition** for every student enrolled in Medical, Nursing, Allied Health Sciences, and Pharmacy programmes.

## 5. UK Visit & Performance Rewards
On achieving the semester target of fifty (50) verified enrolled students, the Partner's lead representative shall be invited for a **fully sponsored UK familiarisation visit** to the OSCT campus, including return airfare (economy), accommodation, and a structured 5-day institutional programme. Exceeding 100 verified enrolments in a semester triggers an additional **performance bonus of 2% on the entire semester's commission pool**.

## 6. Payout Schedule & Locks
Commission is **locked** until the admin has confirmed all three conditions on the student's record: (1) Fee Paid, (2) Safely Arrived at Institute, (3) Biometric Verification & Official Enrolment. Cleared commissions are processed and **disbursed annually on 30th March**.

## 7. Conduct & Compliance
The Partner shall represent OSCT truthfully, shall not make guarantees regarding visa outcomes, and shall comply with the laws and regulations of both the United Kingdom and the Partner's country of operation. Any misrepresentation is grounds for immediate termination and forfeiture of pending commissions.

## 8. Term & Termination
This agreement is effective from the date of digital signature and remains in force for an initial term of **twelve (12) months**, automatically renewing for successive 12-month periods unless terminated in writing with 30 days notice.

## 9. Governing Law
This agreement is governed by the laws of England and Wales. Disputes shall be resolved in the courts of Oxford, United Kingdom.

---

By clicking **"I Agree to these Terms and Conditions"** below, the Partner confirms that they have read, understood, and accept the entirety of this Letter of Agreement and are duly authorised to bind their organisation.`;

const normalizeAgreementContent = (text: string) => text
  .replace(/# OXFORD SKILLS CENTER OF TECHNOLOGY \(OSCT\)/g, '# Letter of Agreement')
  .replace(/Authorised Recruitment Partner — Letter of Agreement/g, 'Authorised Recruitment Partner — Oxford Skills Center of Technology Ltd');

// Tiny markdown-ish renderer: # heading, ## subheading, **bold**, --- divider, paragraphs.
const renderRich = (text: string) => {
  const normalized = normalizeAgreementContent(text);
  const lines = normalized.split('\n');
  const blocks: JSX.Element[] = [];
  let para: string[] = [];
  const flushPara = () => {
    if (para.length) {
      const joined = para.join(' ');
      blocks.push(
        <p key={blocks.length} className="text-sm text-foreground leading-relaxed my-2"
           dangerouslySetInnerHTML={{ __html: joined.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>') }} />
      );
      para = [];
    }
  };
  lines.forEach((raw, i) => {
    const line = raw.trimEnd();
    if (line.startsWith('## ')) {
      flushPara();
      blocks.push(<h3 key={`h2-${i}`} className="text-base font-bold text-foreground mt-5 mb-1">{line.slice(3)}</h3>);
    } else if (line.startsWith('# ')) {
      flushPara();
      blocks.push(<h2 key={`h1-${i}`} className="text-lg font-extrabold text-foreground mt-6 mb-1 text-center">{line.slice(2)}</h2>);
    } else if (line.trim() === '---') {
      flushPara();
      blocks.push(<hr key={`hr-${i}`} className="my-4 border-border" />);
    } else if (line.trim() === '') {
      flushPara();
    } else if (line.startsWith('- ')) {
      flushPara();
      blocks.push(
        <p key={`li-${i}`} className="text-sm text-foreground leading-relaxed ml-4 my-1"
           dangerouslySetInnerHTML={{ __html: '• ' + line.slice(2).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>') }} />
      );
    } else {
      para.push(line);
    }
  });
  flushPara();
  return blocks;
};

// Signature & execution block appended to the printable PDF (and shown in the
// agent's on-screen view once signed). Marked page-break-inside: avoid so the
// PDF pipeline keeps it whole when possible.
const SignatureBlock = ({ app }: { app: any }) => {
  const signedDate = app?.agreement_signed_at
    ? new Date(app.agreement_signed_at).toLocaleString('en-GB')
    : '—';
  return (
    <div
      style={{
        marginTop: '40px',
        padding: '20px 24px',
        border: '2px solid #0f2e4a',
        borderRadius: '6px',
        background: 'rgba(255,255,255,0.85)',
        pageBreakInside: 'avoid',
        breakInside: 'avoid',
      }}
    >
      <p style={{ fontSize: '11px', letterSpacing: '4px', textTransform: 'uppercase', color: '#0f2e4a', margin: '0 0 12px 0', fontWeight: 700 }}>
        Execution &amp; Digital Signature
      </p>
      <div style={{ display: 'flex', gap: '24px', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: '220px' }}>
          <p style={{ fontSize: '10px', color: '#5a6a7a', margin: '0 0 4px 0', textTransform: 'uppercase', letterSpacing: '2px' }}>Partner</p>
          <p style={{ fontSize: '13px', color: '#0f2e4a', margin: 0, fontWeight: 700 }}>{app?.contact_person || '—'}</p>
          <p style={{ fontSize: '12px', color: '#0f2e4a', margin: '2px 0 0 0' }}>{app?.company_name || '—'}</p>
          <p style={{ fontSize: '11px', color: '#5a6a7a', margin: '8px 0 0 0' }}>
            Signed: <strong style={{ color: '#0f2e4a' }}>{signedDate}</strong>
          </p>
          {app?.agreement_signed_ip && (
            <p style={{ fontSize: '10px', color: '#5a6a7a', margin: '2px 0 0 0' }}>IP: {app.agreement_signed_ip}</p>
          )}
        </div>
        <div style={{ flex: 1, minWidth: '220px' }}>
          <p style={{ fontSize: '10px', color: '#5a6a7a', margin: '0 0 4px 0', textTransform: 'uppercase', letterSpacing: '2px' }}>For OSCT</p>
          <p style={{ fontSize: '13px', color: '#0f2e4a', margin: 0, fontWeight: 700, fontStyle: 'italic' }}>OSCT Admissions Office</p>
          <p style={{ fontSize: '12px', color: '#0f2e4a', margin: '2px 0 0 0' }}>Oxford Skills Center of Technology Ltd</p>
          <p style={{ fontSize: '11px', color: '#5a6a7a', margin: '8px 0 0 0' }}>
            Agent ID: <strong style={{ color: '#0f2e4a', fontFamily: '"Courier New", monospace' }}>{app?.agent_code || 'Pending'}</strong>
          </p>
        </div>
      </div>
    </div>
  );
};

// Off-screen A4-width markup used as the html2canvas source for the PDF
// export. Uses the same letterhead, content renderer and secrecy overlay as
// the on-screen viewer so the downloaded PDF is pixel-identical.
const PrintableLetter = ({ app, content }: { app: any; content: string }) => (
  <div
    style={{
      width: `${A4_WIDTH_PX}px`,
      minHeight: '1123px',
      position: 'relative',
      background: IVORY,
      color: NAVY,
      fontFamily: SANS_DOC,
      padding: '32px 40px 48px',
      boxSizing: 'border-box',
    }}
  >
    {/* Ultra-subtle secrecy watermark */}
    <div style={{ ...SECRECY_OVERLAY_STYLE, opacity: 0.03 }} aria-hidden="true" />
    {/* Inner gold hairline frame */}
    <div style={{ position: 'absolute', inset: '14px', border: `1px solid ${GOLD}55`, pointerEvents: 'none', zIndex: 0 }} />
    <div style={{ position: 'relative', zIndex: 1 }}>
      <LetterheadBlock />
      {renderRich(content || '')}
      <SignatureBlock app={app} />
    </div>
  </div>
);

interface Props {
  app: any;
  mode: 'admin' | 'agent';
  onChange?: () => void;
}

const AgentAgreementPanel = ({ app, mode, onChange }: Props) => {
  const { toast } = useToast();
  const sent = !!app?.agreement_sent_at;
  const signed = !!app?.agreement_signed_at;
  const initial = useMemo(() => normalizeAgreementContent(app?.agreement_content || DEFAULT_AGREEMENT(app)), [app?.id]);

  const [editing, setEditing] = useState<boolean>(mode === 'admin' && !sent);
  const [content, setContent] = useState<string>(initial);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const downloadPdf = async () => {
    if (!printRef.current) return;
    setExporting(true);
    try {
      const canvas = await html2canvas(printRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
        windowWidth: printRef.current.scrollWidth,
      });

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidthMm = 210;
      const pageHeightMm = 297;
      const imgWidthMm = pageWidthMm;
      const pxPerMm = canvas.width / imgWidthMm;
      const pageHeightPx = Math.floor(pageHeightMm * pxPerMm);

      let renderedHeightPx = 0;
      let pageIndex = 0;
      while (renderedHeightPx < canvas.height) {
        const sliceHeightPx = Math.min(pageHeightPx, canvas.height - renderedHeightPx);
        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = canvas.width;
        sliceCanvas.height = sliceHeightPx;
        const ctx = sliceCanvas.getContext('2d');
        if (!ctx) break;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
        ctx.drawImage(
          canvas,
          0, renderedHeightPx, canvas.width, sliceHeightPx,
          0, 0, canvas.width, sliceHeightPx,
        );
        const sliceHeightMm = sliceHeightPx / pxPerMm;
        const imgData = sliceCanvas.toDataURL('image/jpeg', 0.95);
        if (pageIndex > 0) pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, 0, imgWidthMm, sliceHeightMm, undefined, 'FAST');
        renderedHeightPx += sliceHeightPx;
        pageIndex += 1;
      }

      const safeCode = (app?.agent_code || app?.company_name || 'agreement').toString().replace(/[^a-zA-Z0-9_-]/g, '_');
      pdf.save(`OSCT-Letter-of-Agreement-${safeCode}.pdf`);
    } catch (e: any) {
      toast({ title: 'PDF export failed', description: e?.message || String(e), variant: 'destructive' });
    } finally {
      setExporting(false);
    }
  };

  const adminSend = async () => {
    if (content.trim().length < 50) {
      toast({ title: 'Agreement looks too short', variant: 'destructive' });
      return;
    }
    setBusy(true);
    const { error } = await (supabase
      .from('agent_applications')
      .update({ agreement_content: content, agreement_sent_at: new Date().toISOString() })
      .eq('id', app.id) as any);
    setBusy(false);
    if (error) {
      toast({ title: 'Failed to send agreement', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Agreement sent', description: 'The agent can now review and sign it in their portal.' });
      notifyAgentPhaseCompleted('Letter of Agreement', app.email, app.contact_person);
      setEditing(false);
      onChange?.();
    }

  };

  const adminSaveDraft = async () => {
    setBusy(true);
    const { error } = await (supabase
      .from('agent_applications')
      .update({ agreement_content: content })
      .eq('id', app.id) as any);
    setBusy(false);
    if (error) toast({ title: 'Save failed', description: error.message, variant: 'destructive' });
    else { toast({ title: 'Draft saved' }); onChange?.(); }
  };

  const agentSign = async () => {
    if (!confirm('By clicking OK you digitally sign the Letter of Agreement. This action is binding and cannot be undone. Continue?')) return;
    setBusy(true);
    let ip: string | null = null;
    try {
      const res = await fetch('https://api.ipify.org?format=json');
      if (res.ok) ip = (await res.json()).ip;
    } catch { /* non-fatal */ }
    const { error } = await (supabase
      .from('agent_applications')
      .update({ agreement_signed_at: new Date().toISOString(), agreement_signed_ip: ip })
      .eq('id', app.id) as any);
    setBusy(false);
    if (error) toast({ title: 'Signing failed', description: error.message, variant: 'destructive' });
    else { toast({ title: '✓ Agreement signed', description: 'Phase 3 complete. Awaiting certification.' }); onChange?.(); }
  };

  // ---------- AGENT VIEW ----------
  if (mode === 'agent') {
    if (!sent) {
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Lock size={14} /> Awaiting Agreement</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Your KYC has been received. The OSCT admissions office is preparing your Letter of Agreement. You will be notified here as soon as it is ready to review.</p>
            <PhaseNoteBox agentApplicationId={app.id} phaseIdentifier="agreement" mode={mode} phaseLabel="Letter of Agreement" />
          </CardContent>
        </Card>
      );
    }
    return (
      <>
        {/* Off-screen print target for PDF export */}
        <div style={{ position: 'fixed', top: 0, left: 0, zIndex: -1, opacity: 0, pointerEvents: 'none' }} aria-hidden="true">
          <div ref={printRef}><PrintableLetter app={app} content={app?.agreement_content || ''} /></div>
        </div>
        <Card className="border-amber-300/60">
          <CardHeader className="pb-3 border-b border-border">
            <div className="flex items-start justify-between gap-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <FileSignature size={14} className="text-amber-600" />
                Letter of Agreement — Phase 3
              </CardTitle>
              {signed ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase">
                  <CheckCircle2 size={10} /> Signed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold uppercase">
                  Pending Signature
                </span>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            {signed && (
              <div className="mb-3 flex justify-end">
                <Button size="sm" onClick={downloadPdf} disabled={exporting} className="bg-[#0f2e4a] hover:bg-[#0a223a] text-white">
                  {exporting ? <Loader2 size={14} className="mr-2 animate-spin" /> : <Download size={14} className="mr-2" />}
                  Download Agreement (PDF)
                </Button>
              </div>
            )}
            <LetterSurface>
              <LetterheadBlock />
              {renderRich(app.agreement_content || '')}
            </LetterSurface>
            {signed ? (
              <div className="mt-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                <ShieldCheck size={14} />
                Digitally signed on {new Date(app.agreement_signed_at).toLocaleString('en-GB')}
                {app.agreement_signed_ip && <span className="opacity-70">· IP {app.agreement_signed_ip}</span>}
              </div>
            ) : (
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <p className="text-[11px] text-muted-foreground italic">
                  Please scroll and read the full document before signing. Your signature is legally binding.
                </p>
                <Button onClick={agentSign} disabled={busy} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                  {busy ? <Loader2 size={14} className="mr-2 animate-spin" /> : <CheckCircle2 size={14} className="mr-2" />}
                  I Agree to these Terms and Conditions
                </Button>
              </div>
            )}
            <PhaseNoteBox agentApplicationId={app.id} phaseIdentifier="agreement" mode={mode} phaseLabel="Letter of Agreement" />
          </CardContent>
        </Card>
      </>
    );
  }

  // ---------- ADMIN VIEW ----------
  return (
    <>
      {/* Off-screen print target for PDF export (admin) */}
      <div style={{ position: 'fixed', top: 0, left: 0, zIndex: -1, opacity: 0, pointerEvents: 'none' }} aria-hidden="true">
        <div ref={printRef}><PrintableLetter app={app} content={app?.agreement_content || content} /></div>
      </div>
      <Card className="border-amber-300/60">
        <CardHeader className="pb-3 border-b border-border">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <FileSignature size={14} className="text-amber-600" />
              Letter of Agreement — Editor
            </CardTitle>
            <div className="flex items-center gap-2">
              {signed && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase">
                  <CheckCircle2 size={10} /> Signed
                </span>
              )}
              {sent && !signed && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold uppercase">
                  Sent · Awaiting Signature
                </span>
              )}
              {!sent && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[10px] font-bold uppercase">
                  Draft
                </span>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {!signed && (
              <Button size="sm" variant="outline" onClick={() => setEditing(e => !e)}>
                {editing ? <><Eye size={12} className="mr-1" /> Preview</> : <><Pencil size={12} className="mr-1" /> Edit</>}
              </Button>
            )}
            {!sent && (
              <Button size="sm" variant="ghost" onClick={() => setContent(DEFAULT_AGREEMENT(app))}>
                Reset to default template
              </Button>
            )}
            {signed && (
              <Button size="sm" onClick={downloadPdf} disabled={exporting} className="ml-auto bg-[#0f2e4a] hover:bg-[#0a223a] text-white">
                {exporting ? <Loader2 size={12} className="mr-1 animate-spin" /> : <Download size={12} className="mr-1" />}
                Download Agreement (PDF)
              </Button>
            )}
          </div>

          {editing ? (
            <Textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              className="min-h-[420px] font-mono text-xs leading-relaxed"
              placeholder="Compose the Letter of Agreement…"
            />
          ) : (
            <LetterSurface>
              <LetterheadBlock />
              {renderRich(content)}
            </LetterSurface>
          )}

          <p className="text-[11px] text-muted-foreground italic">
            Formatting: <code># </code> heading, <code>## </code> subheading, <code>**bold**</code>, <code>- </code> bullet, <code>---</code> divider.
          </p>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
            {!signed && (
              <Button size="sm" variant="outline" onClick={adminSaveDraft} disabled={busy}>
                Save Draft
              </Button>
            )}
            {!sent && (
              <Button size="sm" onClick={adminSend} disabled={busy} className="bg-amber-600 hover:bg-amber-700 text-white">
                {busy ? <Loader2 size={12} className="mr-1 animate-spin" /> : <Send size={12} className="mr-1" />}
                Send Agreement to Agent
              </Button>
            )}
            {sent && !signed && (
              <Button size="sm" variant="outline" onClick={adminSend} disabled={busy}>
                <Send size={12} className="mr-1" /> Re-issue (update & resend)
              </Button>
            )}
            {signed && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                <ShieldCheck size={12} /> Signed by agent on {new Date(app.agreement_signed_at).toLocaleString('en-GB')}
                {app.agreement_signed_ip && <span className="opacity-70 ml-1">· IP {app.agreement_signed_ip}</span>}
              </p>
            )}
          </div>
          <PhaseNoteBox agentApplicationId={app.id} phaseIdentifier="agreement" mode={mode} phaseLabel="Letter of Agreement" />
        </CardContent>
      </Card>
    </>
  );
};

export default AgentAgreementPanel;
