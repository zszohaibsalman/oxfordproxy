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

interface FeeRow {
  description: string;
  amount: string;
}

interface Officer {
  name: string;
  designation: string;
  organization: string;
}

interface CASStatementEditorProps {
  app: any;
  alreadyGenerated?: boolean;
}

const CASStatementEditor = ({ app, alreadyGenerated }: CASStatementEditorProps) => {
  const { toast } = useToast();
  const printRef = useRef<HTMLDivElement>(null);
  const { dbOfficers } = useOfficers();
  const [letterId] = useState<string>(() => getStableLetterId(app.id, 'cas'));
  const [letterSaved, setLetterSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const refNo = `OSC/${new Date().getFullYear()}/${app.reference_number?.replace('APP-', '').replace(/-/g, '') || '000000'}`;

  const programDefaults = getProgramDefaults(app.program_type);

  const [form, setForm] = useState({
    refNo,
    casNumber: '',
    date: '',
    title: 'Confirmation of Acceptance for Studies (CAS)',
    body: `This is to confirm that the above-named student has been offered a place and has been issued a Confirmation of Acceptance for Studies (CAS) by Oxford Skills Center of Technology LTD, a licensed sponsor under the UK Home Office Student Route.`,
    sponsorLicenceNo: '',
    sponsorName: 'Oxford Skills Center of Technology LTD',
    courseStartDate: '',
    courseEndDate: '',
    courseLevel: programDefaults.level,
    courseLength: programDefaults.courseLength,
    tuitionFee: programDefaults.tuitionFee,
    mainStudyAddress: '20 Bardwell Rd, Oxford',
    totalFeeAmount: programDefaults.totalFee,
    scholarshipPercent: '0',
    depositAmount: '1000',
    installmentsCount: '6',
  });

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

  const [feeRows, setFeeRows] = useState<FeeRow[]>([]);

  const [officers, setOfficers] = useState<Officer[]>([
    { name: 'ZOHAIB', designation: 'International Official Coordinator', organization: 'OXFORD SKILLS CENTER OF TECHNOLOGY LTD' },
  ]);

  const [footerAddress, setFooterAddress] = useState('Address: 20 Bardwell Rd, Oxford OX2 6SR, United Kingdom');

  const verifyUrl = getVerificationUrl(letterId);
  const qrData = verifyUrl;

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
        letter_type: 'CAS Statement',
        letter_html: letterHtml,
        reference_number: app.reference_number || null,
        applicant_name: `${app.first_name} ${app.last_name}`,
        course_name: app.course_name || null,
      };
      const { error } = await (supabase.from('generated_letters') as any)
        .upsert(insertData, { onConflict: 'id' });
      if (error) throw error;
      setLetterSaved(true);
      toast({ title: letterSaved ? 'CAS statement updated & saved' : 'CAS statement saved for verification' });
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
    const fileName = sanitizePrintFileName(`${studentName} CAS Statement`);

    await downloadLetterPdf({
      sourceElement: printRef.current,
      fileName,
    });
  };

  const updateForm = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  return (
    <div className="flex gap-4 h-[75vh]">
      {/* LEFT */}
      <div className="w-1/2 overflow-y-auto pr-4 space-y-5 border-r border-border">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">CAS Statement</h3>
          {alreadyGenerated && <Badge variant="outline" className="text-green-600 border-green-300">Already Generated</Badge>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Ref No</Label>
            <Input value={form.refNo} onChange={e => updateForm('refNo', e.target.value)} className="text-xs h-8" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">CAS Number</Label>
            <Input value={form.casNumber} onChange={e => updateForm('casNumber', e.target.value)} className="text-xs h-8" placeholder="e.g. E4G..." />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Date</Label>
            <Input type="date" value={form.date} onChange={e => updateForm('date', e.target.value)} className="text-xs h-8" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Sponsor Licence No</Label>
            <Input value={form.sponsorLicenceNo} onChange={e => updateForm('sponsorLicenceNo', e.target.value)} className="text-xs h-8" />
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-bold text-muted-foreground flex items-center gap-1">📄 CAS Content</p>
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Title</Label>
            <Input value={form.title} onChange={e => updateForm('title', e.target.value)} className="text-xs h-8" />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-muted-foreground">Body</Label>
            <Textarea value={form.body} onChange={e => updateForm('body', e.target.value)} rows={4} className="text-xs" />
          </div>
        </div>

        {/* Course Details */}
        <div className="space-y-3">
          <p className="text-xs font-bold text-muted-foreground flex items-center gap-1">🎓 Course Details</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Course Start Date</Label>
              <Input type="date" value={form.courseStartDate} onChange={e => updateForm('courseStartDate', e.target.value)} className="text-xs h-8" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Course End Date</Label>
              <Input type="date" value={form.courseEndDate} onChange={e => updateForm('courseEndDate', e.target.value)} className="text-xs h-8" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Course Level</Label>
              <Input value={form.courseLevel} onChange={e => updateForm('courseLevel', e.target.value)} className="text-xs h-8" placeholder="e.g. RQF Level 7" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Course Length</Label>
              <Input value={form.courseLength} onChange={e => updateForm('courseLength', e.target.value)} className="text-xs h-8" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Programme Fee</Label>
              <Input value={form.tuitionFee} onChange={e => updateForm('tuitionFee', e.target.value)} className="text-xs h-8" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Main Study Address</Label>
              <Input value={form.mainStudyAddress} onChange={e => updateForm('mainStudyAddress', e.target.value)} className="text-xs h-8" />
            </div>
          </div>
        </div>

        {/* Linked financial inputs */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-muted-foreground">💰 Financial Plan (auto-calculated)</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Total Programme Fee (auto)</Label>
              <Input value={formatGBP(computedTotal)} readOnly className="text-xs h-8 bg-muted/50" />
            </div>
            <div className="space-y-1">
              <Label className="text-[10px] uppercase font-bold text-muted-foreground">Scholarship %</Label>
              <Input type="number" value={form.scholarshipPercent} onChange={e => updateForm('scholarshipPercent', e.target.value)} className="text-xs h-8" />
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
            <div><strong>Net Payable:</strong> {formatGBP(finance.netPayable)}</div>
            <div><strong>Outstanding:</strong> {formatGBP(finance.balance)}</div>
            <div className="col-span-2"><strong>Plan:</strong> {finance.installments > 0 ? `${finance.installments} × ${formatGBP(finance.perInstallment)}` : 'Lump sum'}</div>
          </div>
        </div>

        {/* Extra Fee Rows (optional) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-muted-foreground flex items-center gap-1">➕ Additional Fee Items (optional)</p>
            <Button size="sm" variant="outline" className="h-6 text-[10px]"
              onClick={() => setFeeRows(prev => [...prev, { description: '', amount: '' }])}>
              <Plus size={10} className="mr-1" /> Add Row
            </Button>
          </div>
          {feeRows.map((r, i) => (
            <div key={i} className="flex gap-2 items-start">
              <div className="space-y-1 flex-1">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">Description</Label>
                <Input value={r.description} onChange={e => {
                  const u = [...feeRows]; u[i].description = e.target.value; setFeeRows(u);
                }} className="text-xs h-8" />
              </div>
              <div className="space-y-1 w-28">
                <Label className="text-[10px] uppercase font-bold text-muted-foreground">Amount (£)</Label>
                <Input value={r.amount} onChange={e => {
                  const u = [...feeRows]; u[i].amount = e.target.value; setFeeRows(u);
                }} className="text-xs h-8" />
              </div>
              <button onClick={() => setFeeRows(prev => prev.filter((_, idx) => idx !== i))}
                className="mt-5 text-destructive hover:text-destructive/80"><X size={14} /></button>
            </div>
          ))}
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
          {form.casNumber && (
            <p className="text-[10px] mb-2"><strong>CAS Number:</strong> {form.casNumber}</p>
          )}

          <h2 className="text-center font-bold text-sm mb-3">{form.title.toUpperCase()}</h2>

          {/* Student Details */}
          <p className="font-bold text-[10px] mb-1" style={{ color: '#1a3a5c' }}>STUDENT DETAILS</p>
          <table className="w-full border-collapse mb-3" style={{ fontSize: '10px', tableLayout: 'fixed' }}>
            <colgroup><col style={{ width: '50%' }} /><col style={{ width: '50%' }} /></colgroup>
            <tbody>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Full Name:</strong> {app.title} {app.first_name} {app.last_name}</td>
                <td className="border border-gray-300 p-1"><strong>Date of Birth:</strong> {app.date_of_birth || 'N/A'}</td>
              </tr>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Nationality:</strong> {app.nationality || 'N/A'}</td>
                <td className="border border-gray-300 p-1"><strong>Passport No.:</strong> {app.passport_number || 'N/A'}</td>
              </tr>
            </tbody>
          </table>

          {/* Course Details */}
          <p className="font-bold text-[10px] mb-1" style={{ color: '#1a3a5c' }}>COURSE DETAILS</p>
          <table className="w-full border-collapse mb-3" style={{ fontSize: '10px', tableLayout: 'fixed' }}>
            <colgroup><col style={{ width: '50%' }} /><col style={{ width: '50%' }} /></colgroup>
            <tbody>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Programme:</strong> {app.course_name || 'N/A'}</td>
                <td className="border border-gray-300 p-1"><strong>Level:</strong> {form.courseLevel || 'N/A'}</td>
              </tr>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Mode of Study:</strong> {app.mode_of_study || 'N/A'}</td>
                <td className="border border-gray-300 p-1"><strong>Intake:</strong> {app.intake_semester || 'N/A'}</td>
              </tr>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Start Date:</strong> {form.courseStartDate ? new Date(form.courseStartDate).toLocaleDateString('en-GB') : 'N/A'}</td>
                <td className="border border-gray-300 p-1"><strong>End Date:</strong> {form.courseEndDate ? new Date(form.courseEndDate).toLocaleDateString('en-GB') : 'N/A'}</td>
              </tr>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Course Length:</strong> {form.courseLength || 'N/A'}</td>
                <td className="border border-gray-300 p-1"><strong>Programme Fee:</strong> {form.tuitionFee || 'N/A'}{years > 1 ? ` (Total: ${formatGBP(computedTotal)})` : ''}</td>
              </tr>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Main Study Address:</strong></td>
                <td className="border border-gray-300 p-1">{form.mainStudyAddress}</td>
              </tr>
            </tbody>
          </table>

          {/* Sponsor Details */}
          <p className="font-bold text-[10px] mb-1" style={{ color: '#1a3a5c' }}>SPONSOR DETAILS</p>
          <table className="w-full border-collapse mb-3" style={{ fontSize: '10px', tableLayout: 'fixed' }}>
            <colgroup><col style={{ width: '50%' }} /><col style={{ width: '50%' }} /></colgroup>
            <tbody>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Sponsor Name:</strong> {form.sponsorName}</td>
                <td className="border border-gray-300 p-1"><strong>Licence No.:</strong> {form.sponsorLicenceNo || 'N/A'}</td>
              </tr>
              <tr>
                <td className="border border-gray-300 p-1"><strong>Funding Source:</strong></td>
                <td className="border border-gray-300 p-1">{app.funding_source || 'N/A'}</td>
              </tr>
            </tbody>
          </table>

          {/* Auto-calculated finance summary */}
          <LetterFinanceSummary finance={finance} title="FEE DETAILS (FIRST YEAR)" />

          {feeRows.length > 0 && (
            <>
              <p className="font-bold text-[10px] mb-1" style={{ color: '#dc2626' }}>ADDITIONAL ITEMS</p>
              <table className="w-full border-collapse mb-3" style={{ fontSize: '10px', tableLayout: 'fixed' }}>
                <colgroup><col style={{ width: '50%' }} /><col style={{ width: '50%' }} /></colgroup>
                <thead>
                  <tr>
                    <th className="border border-gray-300 p-1 bg-gray-100">Description</th>
                    <th className="border border-gray-300 p-1 bg-gray-100">Amount (£)</th>
                  </tr>
                </thead>
                <tbody>
                  {feeRows.map((r, i) => (
                    <tr key={i}>
                      <td className="border border-gray-300 p-1">{r.description}</td>
                      <td className="border border-gray-300 p-1 font-bold">{r.amount || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}


          <p className="text-[10px] mb-3">{form.body}</p>

          <LetterSignatureSection officers={officers} dbOfficers={dbOfficers} qrData={qrData} label="Authorised Signatory" />

          <div data-letter-footer style={{ marginTop: '16px', backgroundColor: '#1a3a5c', color: '#fff', textAlign: 'center', padding: '6px 12px', fontSize: '10px', fontWeight: 'bold', borderRadius: '2px' }}>
            {footerAddress}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CASStatementEditor;
