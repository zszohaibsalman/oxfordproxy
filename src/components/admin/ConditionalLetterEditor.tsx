import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Printer, Save } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import LetterheadHeader from './LetterheadHeader';
import LetterSignatureSection from './LetterSignatureSection';
import { useOfficers } from '@/hooks/useOfficers';
import OfficerSelector from './OfficerSelector';
import oxfordLogo from '@/assets/oxford-logo.png';
import { downloadLetterPdf, sanitizePrintFileName } from '@/utils/printLetter';
import { getProgramDefaults } from '@/utils/programDefaults';
import { computeFinance, formatGBP, parseAmount } from '@/utils/letterFinance';
import LetterFinanceSummary from './LetterFinanceSummary';
import { getStableLetterId, getVerificationUrl } from '@/utils/verification';

interface Officer {
  name: string;
  designation: string;
  organization: string;
}

interface ConditionalLetterEditorProps {
  app: any;
  alreadyGenerated?: boolean;
}

const ConditionalLetterEditor = ({ app, alreadyGenerated }: ConditionalLetterEditorProps) => {
  const { toast } = useToast();
  const printRef = useRef<HTMLDivElement>(null);
  const { dbOfficers } = useOfficers();
  const [letterId] = useState<string>(() => getStableLetterId(app.id, 'conditional'));
  const [letterSaved, setLetterSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const refNo = `OSC/${new Date().getFullYear()}/${app.reference_number?.replace('APP-', '').replace(/-/g, '') || '000000'}`;
  const programDefaults = getProgramDefaults(app.program_type);
  const [form, setForm] = useState({
    refNo,
    date: '',
    title: 'Conditional Letter',
    salutation: 'Dear Applicant,',
    body: `Congratulations! You have been conditionally accepted into our technology programme at Oxford Skills Center of Technology Ltd. Due to limited capacity, you must formally accept this offer by the deadline stated below, or it will be automatically withdrawn.`,
    scholarshipPercent: '0',
    tuitionFee: programDefaults.tuitionFee,
    courseLength: programDefaults.courseLength,
    // Linked financial inputs
    totalFeeAmount: programDefaults.totalFee,
    depositAmount: '1000',
    installmentsCount: '6',
    // 1.1 Initial Deposit
    depositText: 'Upon completing the initial {AMOUNT} payment via the bank details below, you will receive your official Acceptance letter. Please include your full name and passport number as the payment reference.',
    // 1.2 Online Payment
    onlinePaymentLink: 'https://pay.tide.co/pay/dcbe1837-093f-481c-b3b1-1eea53c0be25',
    // 1.3 Bank Details
    bankName: 'TIDE Bank',
    bankIban: 'GB98 CLRB 0406 0530 6441 74',
    bankAccountName: 'Oxford Skills Center of Technology Ltd',
    bankAccountType: 'Business International',
    bankSwiftCode: 'CLRBGB22',
    bankAccountNo: 'Current Account',
    bankAddress: '4th Floor, The Featherstone Building, 66 City Road, London, EC1Y 2AL',
    // 3. Deadlines
    deadlineTuition: '2026-09-14',
    deadlineClasses: '2026-09-28',
    deadlineRegistration: '2026-08-17',
    deadlineLateRegistration: '2026-10-12',
    // 4. English Proficiency
    englishProficiency: 'Any English proficiency letter is acceptable, subject to an institutional test upon the student\'s arrival.',
    footerAddress: 'Address: 20 Bardwell Rd, Oxford OX2 6SR, United Kingdom',
  });

  // Derive total fee from per-year Programme Fee × years parsed from Course Length
  const yearsMatch = (form.courseLength || '').match(/(\d+(?:\.\d+)?)/);
  const years = yearsMatch ? parseFloat(yearsMatch[1]) : 1;
  const perYearAmount = parseAmount(form.tuitionFee);
  const computedTotal = perYearAmount * (years || 1);

  const finance = computeFinance({
    totalFee: perYearAmount,
    scholarshipPercent: form.scholarshipPercent,
    depositAmount: form.depositAmount,
    installments: form.installmentsCount,
  });
  const depositDisplay = formatGBP(finance.deposit);

  const [officers, setOfficers] = useState<Officer[]>([
    { name: 'JESSIE FLORENCE', designation: 'INTERNATIONAL ADMISSION COORDINATOR', organization: 'OXFORD SKILLS CENTER OF TECHNOLOGY LTD' },
  ]);

  const verifyUrl = getVerificationUrl(letterId);

  const updateForm = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  const fmtDate = (d: string) => d ? new Date(d).toLocaleDateString('en-GB') : '—';

  const saveLetterToDb = async () => {
    if (!printRef.current) return null;
    setSaving(true);
    try {
      const clone = document.createElement('div');
      clone.innerHTML = printRef.current.innerHTML;
      clone.querySelectorAll('[data-watermark]').forEach(el => el.remove());
      const letterHtml = clone.innerHTML;
      const insertData = {
        id: letterId,
        application_id: app.id,
        letter_type: 'Conditional Offer Letter',
        letter_html: letterHtml,
        reference_number: app.reference_number || null,
        applicant_name: `${app.first_name} ${app.last_name}`,
        course_name: app.course_name || null,
      };
      const { error } = await (supabase.from('generated_letters') as any)
        .upsert(insertData, { onConflict: 'id' });
      if (error) throw error;
      setLetterSaved(true);
      toast({ title: letterSaved ? 'Letter updated & saved' : 'Letter saved for verification' });
      return letterId;
    } catch (err: any) {
      toast({ title: 'Error saving letter', description: err.message, variant: 'destructive' });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndPrint = async () => {
    const savedId = await saveLetterToDb();
    if (!savedId || !printRef.current) return;

    const studentName = `${`${app.first_name ?? ''} ${app.last_name ?? ''}`.trim() || 'Student'}`;
    const fileName = sanitizePrintFileName(`${studentName} Conditional`);

    await downloadLetterPdf({
      sourceElement: printRef.current,
      fileName,
    });
  };

  /* ───────── shared cell style ───────── */
  const td: React.CSSProperties = { border: '1px solid #ccc', padding: '3px 6px', fontSize: '10px', verticalAlign: 'top' };
  const tdB: React.CSSProperties = { ...td, fontWeight: 'bold' };

  return (
    <div className="flex gap-4 h-[75vh]">
      {/* ── LEFT: Edit Form ── */}
      <div className="w-1/2 overflow-y-auto pr-4 space-y-4 border-r border-border">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">Conditional Offer Letter</h3>
          {alreadyGenerated && <Badge variant="outline" className="text-green-600 border-green-300">Already Generated</Badge>}
        </div>

        {/* Ref & Date */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Ref No</Label>
            <Input value={form.refNo} onChange={e => updateForm('refNo', e.target.value)} className="text-xs h-8" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Date</Label>
            <Input type="date" value={form.date} onChange={e => updateForm('date', e.target.value)} className="text-xs h-8" />
          </div>
        </div>

        {/* Letter Content */}
        <div className="space-y-3">
          <p className="text-xs font-bold text-muted-foreground">📄 Letter Content</p>
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Title</Label>
            <Input value={form.title} onChange={e => updateForm('title', e.target.value)} className="text-xs h-8" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Salutation</Label>
            <Input value={form.salutation} onChange={e => updateForm('salutation', e.target.value)} className="text-xs h-8" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Body Paragraph</Label>
            <Textarea value={form.body} onChange={e => updateForm('body', e.target.value)} rows={4} className="text-xs" />
          </div>
        </div>

        {/* Programme & Fee */}
        <div className="space-y-3">
          <p className="text-xs font-bold text-muted-foreground">📋 Programme & Fee Details</p>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Programme Fee</Label>
              <Input value={form.tuitionFee} onChange={e => updateForm('tuitionFee', e.target.value)} className="text-xs h-8" placeholder="e.g. £10,000" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Scholarship %</Label>
              <Input value={form.scholarshipPercent} onChange={e => updateForm('scholarshipPercent', e.target.value)} className="text-xs h-8" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Course Length</Label>
              <Input value={form.courseLength} onChange={e => updateForm('courseLength', e.target.value)} className="text-xs h-8" placeholder="e.g. 2 Years" />
            </div>
          </div>
        </div>

        {/* 1.1 Initial Deposit */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-muted-foreground">💰 1.1. Initial Deposit</p>
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Deposit Amount (GBP)</Label>
            <Input type="number" value={form.depositAmount} onChange={e => updateForm('depositAmount', e.target.value)} className="text-xs h-8" placeholder="e.g. 1000" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Deposit Paragraph (use {"{AMOUNT}"} for amount)</Label>
            <Textarea value={form.depositText} onChange={e => updateForm('depositText', e.target.value)} rows={3} className="text-xs" />
          </div>
        </div>

        {/* 1.2 Online Payment */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-muted-foreground">🌐 1.2. Online Payment Facility</p>
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Payment Link URL</Label>
            <Input value={form.onlinePaymentLink} onChange={e => updateForm('onlinePaymentLink', e.target.value)} className="text-xs h-8" placeholder="https://..." />
          </div>
        </div>

        {/* 1.3 Bank Details */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-muted-foreground">🏦 1.3. Bank Details</p>
          <div className="grid grid-cols-2 gap-2">
            {([['bankName','Bank Name'],['bankIban','IBAN No.'],['bankAccountName','Account Name'],['bankAccountType','Account Type'],['bankSwiftCode','Swift Code'],['bankAccountNo','Account Nature'],['bankAddress','Bank Address']] as [string,string][]).map(([key, label]) => (
              <div key={key} className="space-y-1">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">{label}</Label>
                <Input value={(form as any)[key]} onChange={e => updateForm(key, e.target.value)} className="text-xs h-8" />
              </div>
            ))}
          </div>
        </div>

        {/* 2. Financial Obligation — auto-linked */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-muted-foreground">💳 2. Financial Obligation Plans (auto-calculated from Programme Fee × Course Length)</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Total Programme Fee (auto)</Label>
              <Input value={formatGBP(computedTotal)} readOnly className="text-xs h-8 bg-muted/50" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Initial Deposit (GBP)</Label>
              <Input type="number" value={form.depositAmount} onChange={e => updateForm('depositAmount', e.target.value)} className="text-xs h-8" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Number of Installments</Label>
              <Input type="number" value={form.installmentsCount} onChange={e => updateForm('installmentsCount', e.target.value)} className="text-xs h-8" min="0" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[10px] bg-muted/40 rounded p-2">
            <div><strong>Per Year:</strong> {formatGBP(perYearAmount)} × {years} yr</div>
            <div><strong>Gross Total:</strong> {formatGBP(computedTotal)}</div>
            <div><strong>Scholarship:</strong> {finance.scholarshipPercent}% = {formatGBP(finance.scholarshipAmount)}</div>
            <div><strong>Net Payable:</strong> {formatGBP(finance.netPayable)}</div>
            <div><strong>Deposit:</strong> {formatGBP(finance.deposit)}</div>
            <div><strong>Balance:</strong> {formatGBP(finance.balance)}</div>
            <div className="col-span-2"><strong>Plan:</strong> {finance.installments > 0 ? `${finance.installments} × ${formatGBP(finance.perInstallment)}` : 'Lump sum'}</div>
          </div>
        </div>


        {/* 3. Deadlines */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-muted-foreground">📅 3. Critical Academic Deadlines</p>
          <div className="grid grid-cols-2 gap-2">
            {([['deadlineTuition','Tuition Payment Deadline'],['deadlineClasses','Classes Commencement Date'],['deadlineRegistration','Registration Date'],['deadlineLateRegistration','Late Registration Date']] as [string,string][]).map(([key, label]) => (
              <div key={key} className="space-y-1">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">{label}</Label>
                <Input type="date" value={(form as any)[key]} onChange={e => updateForm(key, e.target.value)} className="text-xs h-8" />
              </div>
            ))}
          </div>
        </div>

        {/* 4. English Proficiency */}
        <div className="space-y-1">
          <Label className="text-[10px] uppercase font-bold text-muted-foreground">4. English Proficiency Note</Label>
          <Textarea value={form.englishProficiency} onChange={e => updateForm('englishProficiency', e.target.value)} rows={3} className="text-xs" />
        </div>

        {/* Officers */}
        <OfficerSelector officers={officers} setOfficers={setOfficers} dbOfficers={dbOfficers} />

        {/* Footer Address */}
        <div className="space-y-1">
          <Label className="text-[10px] uppercase font-bold text-muted-foreground">Footer Address</Label>
          <Input value={form.footerAddress} onChange={e => updateForm('footerAddress', e.target.value)} className="text-xs h-8" />
        </div>
      </div>

      {/* ── RIGHT: Live Preview ── */}
      <div className="w-1/2 overflow-y-auto relative">
        <div className="sticky top-0 z-10 flex justify-end gap-2 mb-2 bg-background/80 backdrop-blur-sm pb-1">
          <Button size="sm" onClick={saveLetterToDb} disabled={saving} className="gap-1" variant="outline">
            <Save size={14} /> {saving ? 'Saving...' : letterSaved ? 'Update' : 'Save'}
          </Button>
          <Button size="sm" onClick={handleSaveAndPrint} disabled={saving} className="gap-1 bg-green-600 hover:bg-green-700 text-white">
            <Printer size={14} /> Save & Print
          </Button>
        </div>

        {/* ── A4 Preview ── */}
        <div
          ref={printRef}
          className="security-paper"
          style={{
            fontFamily: "'Times New Roman', serif",
            color: '#1a1a2e',
            padding: '28px 32px',
            border: '1px solid #ddd',
            borderRadius: '6px',
            fontSize: '10.5px',
            lineHeight: 1.4,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Watermark — excluded from print via data-watermark attribute */}
          <div data-watermark="true" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', zIndex: 0, opacity: 0.07 }}>
            <img src={oxfordLogo} alt="" style={{ width: '340px', height: '340px', objectFit: 'contain' }} />
          </div>

          <div style={{ position: 'relative', zIndex: 1 }}>
            {/* Letterhead */}
            <LetterheadHeader />

            {/* Ref & Date */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '10px' }}>
              <span><strong>Ref. No.:</strong> {form.refNo}</span>
              <span><strong>Date:</strong> {form.date ? fmtDate(form.date) : 'DD/MM/YYYY'}</span>
            </div>

            {/* Title */}
            <h2 style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '13px', marginBottom: '10px', textTransform: 'uppercase' }}>
              {form.title}
            </h2>

            {/* Salutation & Body */}
            <p style={{ fontWeight: 'bold', marginBottom: '4px' }}>{form.salutation}</p>
            <p style={{ textAlign: 'justify', marginBottom: '10px', color: '#1e40af' }}>{form.body}</p>

            {/* Student Details Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '10px', tableLayout: 'fixed' }}>
              <colgroup>
                <col style={{ width: '22%' }} />
                <col style={{ width: '28%' }} />
                <col style={{ width: '22%' }} />
                <col style={{ width: '28%' }} />
              </colgroup>
              <tbody>
                <tr>
                  <td style={td}><strong>Name:</strong></td>
                  <td style={td}>{app.title || ''} {app.first_name} {app.last_name}</td>
                  <td style={td}><strong>Programme:</strong></td>
                  <td style={td}>{app.course_name || ''}</td>
                </tr>
                <tr>
                  <td style={td}><strong>Passport No.:</strong></td>
                  <td style={td}>{app.passport_number || ''}</td>
                  <td style={td}><strong>Scholarship Status:</strong></td>
                  <td style={td}>{form.scholarshipPercent ? `${form.scholarshipPercent}%` : ''}</td>
                </tr>
                <tr>
                  <td style={td}><strong>Date of Birth:</strong></td>
                  <td style={td}>{app.date_of_birth || ''}</td>
                  <td style={td}><strong>Programme Fee:</strong></td>
                  <td style={td}>{form.tuitionFee || ''}{years > 1 ? ` (Total: ${formatGBP(computedTotal)})` : ''}</td>
                </tr>
                <tr>
                  <td style={td}><strong>Semester/Academic Year:</strong></td>
                  <td style={td}>{app.intake_semester || ''}</td>
                  <td style={td}><strong>Course Length:</strong></td>
                  <td style={td}>{form.courseLength || ''}</td>
                </tr>
              </tbody>
            </table>

            {/* Provisions of Acceptance */}
            <p style={{ fontWeight: 'bold', fontSize: '11px', marginBottom: '4px' }}>Provisions of Acceptance</p>

            {/* 1. Basic Conditions */}
            <p style={{ fontWeight: 'bold', marginBottom: '2px' }}>1. Basic Conditions:</p>

            {/* 1.1 Initial Deposit */}
            <p style={{ marginLeft: '8px', marginBottom: '2px' }}><strong>1.1. Initial Deposit:</strong></p>
            <p style={{ marginLeft: '8px', marginBottom: '6px' }}>
              {form.depositText.split('{AMOUNT}').map((part, i, arr) => (
                <span key={i}>{part}{i < arr.length - 1 && <strong>{depositDisplay}</strong>}</span>
              ))}
            </p>

            {/* 1.2 Online Payment */}
            <p style={{ marginLeft: '8px', marginBottom: '6px' }}>
              <strong>1.2. Online Payment Facility:</strong>{' '}
              You may also use the online payment via link{' '}
              {form.onlinePaymentLink
                ? <a href={form.onlinePaymentLink} target="_blank" rel="noopener noreferrer" style={{ color: '#dc2626', textDecoration: 'underline', fontWeight: 'bold' }}>{form.onlinePaymentLink}</a>
                : <span style={{ color: '#999' }}>……………………………………</span>
              }
            </p>

            {/* 1.3 Bank Details */}
            <p style={{ marginLeft: '8px', marginBottom: '3px' }}><strong>1.3. Bank Details:</strong></p>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '8px', marginLeft: '0', tableLayout: 'fixed' }}>
              <colgroup>
                <col style={{ width: '22%' }} />
                <col style={{ width: '28%' }} />
                <col style={{ width: '22%' }} />
                <col style={{ width: '28%' }} />
              </colgroup>
              <tbody>
                <tr>
                  <td style={td}><strong>Bank Name:</strong></td>
                  <td style={td}>{form.bankName}</td>
                  <td style={td}><strong>IBAN No.:</strong></td>
                  <td style={td}>{form.bankIban}</td>
                </tr>
                <tr>
                  <td style={td}><strong>Account Name:</strong></td>
                  <td style={td}>{form.bankAccountName}</td>
                  <td style={td}><strong>Account Type:</strong></td>
                  <td style={td}>{(form as any).bankAccountType}</td>
                </tr>
                <tr>
                  <td style={td}><strong>Swift Code:</strong></td>
                  <td style={td}>{form.bankSwiftCode}</td>
                  <td style={td}><strong>Account Nature:</strong></td>
                  <td style={td}>{form.bankAccountNo}</td>
                </tr>
                <tr>
                  <td style={td}><strong>Bank Address:</strong></td>
                  <td style={td} colSpan={3}>{form.bankAddress}</td>
                </tr>
              </tbody>
            </table>

            {/* 2. Financial Obligation Plans — auto-calculated */}
            <p style={{ fontWeight: 'bold', marginBottom: '3px' }}>2. Financial Obligation Plans (First Year):</p>
            <LetterFinanceSummary finance={finance} />


            {/* 3. Critical Academic Deadlines */}
            <p style={{ fontWeight: 'bold', marginBottom: '3px' }}>3. Critical Academic Deadlines:</p>
            <ol style={{ marginLeft: '16px', marginBottom: '8px', paddingLeft: '16px', fontSize: '10.5px' }}>
              <li style={{ marginBottom: '2px' }}><strong>Registration Date (Online Enrollment Opens):</strong> {fmtDate(form.deadlineRegistration)}</li>
              <li style={{ marginBottom: '2px' }}><strong>Tuition Payment Deadline:</strong> {fmtDate(form.deadlineTuition)}</li>
              <li style={{ marginBottom: '2px' }}><strong>Classes Commencement Date:</strong> {fmtDate(form.deadlineClasses)}</li>
              <li style={{ marginBottom: '2px' }}><strong>Late Registration Date:</strong> {fmtDate(form.deadlineLateRegistration)}</li>
            </ol>

            {/* 4. English Proficiency */}
            <p style={{ fontWeight: 'bold', marginBottom: '3px' }}>4. English Proficiency:</p>
            <p style={{ marginBottom: '4px', textAlign: 'justify' }}>{form.englishProficiency}</p>
            <p style={{ borderBottom: '1px solid #aaa', marginBottom: '6px', lineHeight: '1' }}>&nbsp;</p>

            {/* Signatures */}
            <LetterSignatureSection officers={officers} dbOfficers={dbOfficers} qrData={verifyUrl} />

            {/* Footer */}
            <div data-letter-footer style={{
              marginTop: '14px',
              backgroundColor: '#1a3a5c',
              color: '#fff',
              textAlign: 'center',
              padding: '6px 12px',
              fontSize: '10px',
              borderRadius: '3px',
              letterSpacing: '0.3px',
            }}>
              {form.footerAddress}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConditionalLetterEditor;
