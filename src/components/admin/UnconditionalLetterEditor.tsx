import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Printer, Plus, X, Save } from 'lucide-react';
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

interface BankDetails {
  bankName: string;
  iban: string;
  accountName: string;
  accountNo: string;
  swiftCode: string;
  sortCode: string;
  bankAddress: string;
}

interface Deadline {
  label: string;
  date: string;
}

interface Officer {
  name: string;
  designation: string;
  organization: string;
}

interface UnconditionalLetterEditorProps {
  app: any;
  alreadyGenerated?: boolean;
}

const UnconditionalLetterEditor = ({ app, alreadyGenerated }: UnconditionalLetterEditorProps) => {
  const { toast } = useToast();
  const printRef = useRef<HTMLDivElement>(null);
  const { dbOfficers } = useOfficers();
  const [letterId] = useState<string>(() => getStableLetterId(app.id, 'unconditional'));
  const [letterSaved, setLetterSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const refNo = `OSC/${new Date().getFullYear()}/${app.reference_number?.replace('APP-', '').replace(/-/g, '') || '000000'}`;

  const programDefaults = getProgramDefaults(app.program_type);

  const [form, setForm] = useState({
    refNo,
    date: '',
    title: 'Unconditional Offer Letter',
    salutation: `Dear Applicant,`,
    body: `We are delighted to inform you that your application has been fully reviewed and all conditions have been met. You are hereby offered an unconditional place at Oxford Skills Center of Technology LTD.`,
    tuitionFee: programDefaults.tuitionFee,
    courseLength: programDefaults.courseLength,
    scholarshipPercent: '0',
    totalFeeAmount: programDefaults.totalFee,
    deposit: '1000',
    installmentsCount: '6',
    enrolmentNote: 'Please confirm your acceptance within 14 days by submitting the required enrolment documents and making the necessary payment.',
  });

  const [bank, setBank] = useState<BankDetails>({
    bankName: 'TIDE Bank',
    iban: 'GB98 CLRB 0406 0530 6441 74',
    accountName: 'Oxford Skills Center of Technology Ltd (Business International)',
    accountNo: 'Current Account',
    swiftCode: 'CLRBGB22',
    sortCode: '',
    bankAddress: '4th Floor, The Featherstone Building, 66 City Road, London, EC1Y 2AL',
  });

  const [deadlines, setDeadlines] = useState<Deadline[]>([
    { label: 'Tuition Payment Deadline', date: '2026-09-14' },
    { label: 'Classes Start', date: '2026-09-28' },
    { label: 'Registration Date', date: '2026-08-17' },
    { label: 'Late Registration Date', date: '2026-10-12' },
  ]);

  const [officers, setOfficers] = useState<Officer[]>([
    { name: 'ZOHAIB', designation: 'International Official Coordinator', organization: 'OXFORD SKILLS CENTER OF TECHNOLOGY LTD' },
  ]);

  const [footerAddress, setFooterAddress] = useState('Address: 20 Bardwell Rd, Oxford OX2 6SR, United Kingdom');

  const verifyUrl = getVerificationUrl(letterId);
  const qrData = verifyUrl;

  const yearsMatch = (form.courseLength || '').match(/(\d+(?:\.\d+)?)/);
  const years = yearsMatch ? parseFloat(yearsMatch[1]) : 1;
  const perYearAmount = parseAmount(form.tuitionFee);
  const computedTotal = perYearAmount * (years || 1);

  const finance = computeFinance({
    totalFee: perYearAmount,
    scholarshipPercent: form.scholarshipPercent,
    depositAmount: form.deposit,
    installments: form.installmentsCount,
  });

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
        letter_type: 'Unconditional Offer Letter',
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
      toast({ title: 'Error saving', description: err.message, variant: 'destructive' });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndPrint = async () => {
    const savedId = await saveLetterToDb();
    if (!savedId || !printRef.current) return;

    const studentName = `${`${app.first_name ?? ''} ${app.last_name ?? ''}`.trim() || 'Student'}`;
    const fileName = sanitizePrintFileName(`${studentName} Unconditional`);

    await downloadLetterPdf({
      sourceElement: printRef.current,
      fileName,
    });
  };

  const updateForm = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));
  const updateBank = (key: string, value: string) => setBank(prev => ({ ...prev, [key]: value }));

  return (
    <div className="flex gap-4 h-[75vh]">
      {/* LEFT */}
      <div className="w-1/2 overflow-y-auto pr-4 space-y-5 border-r border-border">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">Unconditional Offer Letter</h3>
          {alreadyGenerated && <Badge variant="outline" className="text-green-600 border-green-300">Already Generated</Badge>}
        </div>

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

        <div className="space-y-3">
          <p className="text-xs font-bold text-muted-foreground flex items-center gap-1">📄 Letter Content</p>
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

        <div className="space-y-3">
          <p className="text-xs font-bold text-muted-foreground flex items-center gap-1">📋 Programme & Fee (auto-linked)</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Programme Fee Display</Label>
              <Input value={form.tuitionFee} onChange={e => updateForm('tuitionFee', e.target.value)} className="text-xs h-8" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Course Length</Label>
              <Input value={form.courseLength} onChange={e => updateForm('courseLength', e.target.value)} className="text-xs h-8" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Total Fee (auto)</Label>
              <Input value={formatGBP(computedTotal)} readOnly className="text-xs h-8 bg-muted/50" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Scholarship %</Label>
              <Input type="number" value={form.scholarshipPercent} onChange={e => updateForm('scholarshipPercent', e.target.value)} className="text-xs h-8" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Initial Deposit (GBP)</Label>
              <Input type="number" value={form.deposit} onChange={e => updateForm('deposit', e.target.value)} className="text-xs h-8" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Number of Installments</Label>
              <Input type="number" value={form.installmentsCount} onChange={e => updateForm('installmentsCount', e.target.value)} className="text-xs h-8" min="0" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[10px] bg-muted/40 rounded p-2">
            <div><strong>Net Payable:</strong> {formatGBP(finance.netPayable)}</div>
            <div><strong>Balance after Deposit:</strong> {formatGBP(finance.balance)}</div>
            <div className="col-span-2"><strong>Installments:</strong> {finance.installments > 0 ? `${finance.installments} × ${formatGBP(finance.perInstallment)}` : 'Lump sum'}</div>
          </div>
        </div>


        <div className="space-y-3">
          <p className="text-xs font-bold text-muted-foreground flex items-center gap-1">🏦 Bank Details</p>
          <div className="grid grid-cols-2 gap-2">
          {Object.entries({
              bankName: 'Bank Name', iban: 'IBAN', accountName: 'Account Name',
              accountNo: 'Account Nature', swiftCode: 'Swift Code', sortCode: 'Sort Code', bankAddress: 'Bank Address'
            }).map(([key, label]) => (
              <div key={key} className="space-y-1">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">{label}</Label>
                <Input value={(bank as any)[key]} onChange={e => updateBank(key, e.target.value)} className="text-xs h-8" />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-bold text-muted-foreground flex items-center gap-1">📅 Critical Academic Deadlines</p>
          <div className="grid grid-cols-2 gap-2">
            {deadlines.map((d, i) => (
              <div key={i} className="space-y-1">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">{d.label}</Label>
                <Input type="date" value={d.date} onChange={e => {
                  const u = [...deadlines]; u[i].date = e.target.value; setDeadlines(u);
                }} className="text-xs h-8" />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <Label className="text-[10px] uppercase font-bold text-muted-foreground">Enrolment Note</Label>
          <Textarea value={form.enrolmentNote} onChange={e => updateForm('enrolmentNote', e.target.value)} rows={2} className="text-xs" />
        </div>

        {/* Officers */}
        <OfficerSelector officers={officers} setOfficers={setOfficers} dbOfficers={dbOfficers} />

        <div className="space-y-1">
          <Label className="text-[10px] uppercase font-bold text-muted-foreground">Footer Address</Label>
          <Input value={footerAddress} onChange={e => setFooterAddress(e.target.value)} className="text-xs h-8" />
        </div>
      </div>

      {/* RIGHT: Preview */}
      <div className="w-1/2 overflow-y-auto relative">
        <div className="sticky top-0 z-10 flex justify-end gap-2 mb-2">
          <Button size="sm" onClick={saveLetterToDb} disabled={saving} variant="outline" className="gap-1">
            <Save size={14} /> {saving ? 'Saving...' : letterSaved ? 'Update' : 'Save'}
          </Button>
          <Button size="sm" onClick={handleSaveAndPrint} disabled={saving} className="gap-1 bg-green-600 hover:bg-green-700 text-white">
            <Printer size={14} /> Save & Print
          </Button>
        </div>

        <div ref={printRef} className="security-paper text-slate-900 p-6 border border-border rounded-lg text-xs leading-relaxed relative overflow-hidden"
          style={{ fontFamily: "'Times New Roman', serif" }}>
          {/* Watermark — excluded from print via data-watermark attribute */}
          <div data-watermark="true" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', zIndex: 0, opacity: 0.07 }}>
            <img src={oxfordLogo} alt="" style={{ width: '340px', height: '340px', objectFit: 'contain' }} />
          </div>
          <LetterheadHeader />

          <div className="flex justify-between text-[10px] mb-3">
            <span><strong>Ref. No.:</strong> {form.refNo}</span>
            <span><strong>Date:</strong> {form.date ? new Date(form.date).toLocaleDateString('en-GB') : 'DD/MM/YYYY'}</span>
          </div>

          <h2 className="text-center font-bold text-sm mb-3">{form.title.toUpperCase()}</h2>

          <p className="font-bold mb-1">{form.salutation}</p>
          <p className="mb-3" style={{ color: '#2563eb' }}>{form.body}</p>

          {/* Student Details Table */}
          <table className="w-full border-collapse mb-3" style={{ fontSize: '10px', tableLayout: 'fixed' }}>
            <colgroup><col style={{ width: '50%' }} /><col style={{ width: '50%' }} /></colgroup>
            <tbody>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Name:</strong> {app.title} {app.first_name} {app.last_name}</td>
                <td className="border border-gray-300 p-1"><strong>Programme:</strong> {app.course_name || 'N/A'}</td>
              </tr>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Passport No.:</strong> {app.passport_number || 'N/A'}</td>
                <td className="border border-gray-300 p-1"><strong>Scholarship:</strong> {form.scholarshipPercent}%</td>
              </tr>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Date of Birth:</strong> {app.date_of_birth || 'N/A'}</td>
                <td className="border border-gray-300 p-1"><strong>Programme Fee:</strong> {form.tuitionFee}{years > 1 ? ` (Total: ${formatGBP(computedTotal)})` : ''}</td>
              </tr>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Course Length:</strong> {form.courseLength || 'N/A'}</td>
                <td className="border border-gray-300 p-1"><strong>Semester/Academic Year:</strong> {app.intake_semester || 'N/A'}</td>
              </tr>
            </tbody>
          </table>

          {/* Financial — auto-linked */}
          <LetterFinanceSummary finance={finance} title="FINANCIAL DETAILS (FIRST YEAR)" />


          {/* Bank Details */}
          <p className="font-bold text-[10px] mb-1">Bank Details:</p>
          <table className="w-full border-collapse mb-3" style={{ fontSize: '9px', tableLayout: 'fixed' }}>
            <colgroup><col style={{ width: '50%' }} /><col style={{ width: '50%' }} /></colgroup>
            <tbody>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Bank Name:</strong> {bank.bankName}</td>
                <td className="border border-gray-300 p-1"><strong>IBAN No:</strong> {bank.iban}</td>
              </tr>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Account Name:</strong> {bank.accountName}</td>
                <td className="border border-gray-300 p-1"><strong>Swift Code:</strong> {bank.swiftCode}</td>
              </tr>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Account Nature:</strong> {bank.accountNo}</td>
                <td className="border border-gray-300 p-1"><strong>Sort Code:</strong> {bank.sortCode}</td>
              </tr>
              <tr>
                <td className="border border-gray-300 p-1" colSpan={2}><strong>Bank Address:</strong> {bank.bankAddress}</td>
              </tr>
            </tbody>
          </table>

          {/* Deadlines */}
          <p className="font-bold text-[10px] mb-1" style={{ color: '#dc2626' }}>CRITICAL ACADEMIC DEADLINES</p>
          <ol style={{ marginLeft: '16px', marginBottom: '12px', paddingLeft: '16px', fontSize: '10.5px' }}>
            <li style={{ marginBottom: '2px' }}><strong>Registration Date (Online Enrollment Opens):</strong> {deadlines.find(d => d.label === 'Registration Date')?.date ? new Date(deadlines.find(d => d.label === 'Registration Date')!.date).toLocaleDateString('en-GB') : '—'}</li>
            <li style={{ marginBottom: '2px' }}><strong>Tuition Payment Deadline:</strong> {deadlines.find(d => d.label === 'Tuition Payment Deadline')?.date ? new Date(deadlines.find(d => d.label === 'Tuition Payment Deadline')!.date).toLocaleDateString('en-GB') : '—'}</li>
            <li style={{ marginBottom: '2px' }}><strong>Classes Commencement Date:</strong> {deadlines.find(d => d.label === 'Classes Start')?.date ? new Date(deadlines.find(d => d.label === 'Classes Start')!.date).toLocaleDateString('en-GB') : '—'}</li>
            <li style={{ marginBottom: '2px' }}><strong>Late Registration Date:</strong> {deadlines.find(d => d.label === 'Late Registration Date')?.date ? new Date(deadlines.find(d => d.label === 'Late Registration Date')!.date).toLocaleDateString('en-GB') : '—'}</li>
          </ol>

          <p className="text-[10px] mb-4">{form.enrolmentNote}</p>

          <LetterSignatureSection officers={officers} dbOfficers={dbOfficers} qrData={qrData} />

          <div data-letter-footer style={{ marginTop: '16px', backgroundColor: '#1a3a5c', color: '#fff', textAlign: 'center', padding: '6px 12px', fontSize: '10px', fontWeight: 'bold', borderRadius: '2px' }}>
            {footerAddress}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UnconditionalLetterEditor;
