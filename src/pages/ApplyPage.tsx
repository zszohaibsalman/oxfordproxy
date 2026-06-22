import { useState, useRef, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import oxfordLogo from '@/assets/oxford-logo.png';
import SEOHead from '@/components/shared/SEOHead';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { DateOfBirthInput, CountrySelect, NationalitySelect } from '@/components/shared/FormFields';
import { CheckCircle, Upload, Loader, AlertCircle, Search } from 'lucide-react';
import { courses } from '@/data/constants';
import { CourseCombobox } from '@/components/shared/CourseCombobox';
import { findCourseByTitle } from '@/data/allCoursesMaster';

const SECTIONS = [
  '1. Personal Information',
  '2. Guardian / Emergency Contact',
  '3. Contact Information',
  '4. Programme Details',
  '5. Educational Background',
  '6. Documents Upload',
  '7. Declaration',
];

const selectClass = 'w-full border border-border rounded-md p-2.5 text-sm bg-background focus:border-primary focus:ring-1 focus:ring-primary outline-none min-h-[44px]';
const inputClass = selectClass;
const labelClass = 'block text-xs font-semibold text-primary mb-1';

interface ApplyPageProps {
  /** When rendered inside the Agent Portal, the logged-in agent's code (e.g. OSCT-AGNT-01001).
   *  Stored on the submitted application so the student is permanently linked to that agent. */
  agentCode?: string;
  /** The agent's auth user id — also persisted on the application row. */
  agentUserId?: string;
}

const ApplyPage = ({ agentCode, agentUserId }: ApplyPageProps = {}) => {
  const { toast } = useToast();
  const { user, profile } = useAuth();
  const navigate = useNavigate();


  // Prefill email/name from the authenticated user
  useEffect(() => {
    if (!user) return;
    setForm(prev => ({
      ...prev,
      email: prev.email || user.email || '',
      first_name: prev.first_name || profile?.first_name || '',
      last_name: prev.last_name || profile?.last_name || '',
    }));
  }, [user, profile]);

  const [searchParams] = useSearchParams();
  const preselectedCourse = searchParams.get('course') || '';
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [refNumber, setRefNumber] = useState('');
  const formRef = useRef<HTMLFormElement>(null);

  const initialForm = {
    title: '', gender: '', first_name: '', last_name: '',
    date_of_birth: '', country_of_birth: '', nationality: '', passport_number: '',
    guardian_name: '', guardian_relationship: '', guardian_phone: '',
    address: '', city: '', postcode: '', country: '', phone: '', email: '',
    visa_required: '', living_in_uk: '', intake_semester: 'September 2026', mode_of_study: '',
    course_name: preselectedCourse,
    course_duration: preselectedCourse ? (findCourseByTitle(preselectedCourse)?.duration || '') : '',
    course_level: preselectedCourse ? (findCourseByTitle(preselectedCourse)?.level || '') : '',
    course_code: preselectedCourse ? (findCourseByTitle(preselectedCourse)?.code || '') : '',
    highest_qualification: '', institute_name: '', marks_gpa: '', year_of_completion: '',
    english_proficiency: '', funding_source: '',
  };
  const initialFiles: Record<string, File | null> = {
    matriculation: null, intermediate: null, bachelors_transcript: null, masters_transcript: null,
    phd_doctorate: null, other_degrees: null, bed: null, med: null,
    professional_qualifications: null, cv_resume: null,
    passport_photo: null, national_id: null, passport_copy: null, domicile_proof: null,
    birth_certificate: null, driving_licence: null, english_certificate: null,
  };

  const [form, setForm] = useState(initialForm);
  const [files, setFiles] = useState<Record<string, File | null>>(initialFiles);

  const [declaration, setDeclaration] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFile = (key: string, file: File | null) => {
    setFiles(prev => ({ ...prev, [key]: file }));
  };

  const uploadFile = async (file: File, folder: string): Promise<string | null> => {
    const ext = file.name.split('.').pop();
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from('application-documents').upload(path, file);
    if (error) return null;
    const { data } = supabase.storage.from('application-documents').getPublicUrl(path);
    return data.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return; // Guard against duplicate clicks
    if (!declaration) {
      toast({ title: 'Declaration required', description: 'Please agree to the declaration before submitting.', variant: 'destructive' });
      return;
    }
    if (!form.first_name || !form.last_name || !form.email) {
      toast({ title: 'Missing fields', description: 'First name, last name, and email are required.', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      // Upload documents to Supabase Storage
      const docUrls: Record<string, string | null> = {};
      for (const [key, file] of Object.entries(files)) {
        if (file) {
          docUrls[key + '_url'] = await uploadFile(file, key);
        }
      }

      // ──────────────────────────────────────────────────────────────────
      // RLS NOTE — `student_applications` lives in the EXTERNAL Supabase
      // project (see src/integrations/supabase/external-client.ts). For
      // this anonymous public form to succeed, the table MUST either have
      // RLS disabled, or have an INSERT policy that allows the `anon` role
      // with `WITH CHECK (true)`. If submissions fail with
      // "new row violates row-level security policy", add such a policy
      // in the external Supabase dashboard. The `anon` role must also
      // have GRANT INSERT on the table.
      // ──────────────────────────────────────────────────────────────────
      const { data, error } = await supabase
        .from('student_applications')
        .insert({
          ...form,
          ...docUrls,
          declaration_agreed: true,
          user_id: user?.id ?? null,
          // Hidden agent attribution — set when this form is rendered inside the Agent Portal.
          ...(agentCode ? { agent_code: agentCode } : {}),
          ...(agentUserId ? { agent_user_id: agentUserId } : {}),
        } as any)
        .select('reference_number, created_at')
        .single();


      if (error) throw error;

      const refNum = data?.reference_number || '';
      const submittedAt = data?.created_at || new Date().toISOString();
      setRefNumber(refNum);
      setSubmitted(true);

      // Clear form state entirely after a successful submission
      setForm(initialForm);
      setFiles(initialFiles);
      setDeclaration(false);

      toast({
        title: 'Application submitted successfully!',
        description: `Your reference number is ${refNum}. Please save it for tracking.`,
      });

      // Send confirmation email (fire-and-forget)
      supabase.functions.invoke('send-application-confirmation', {
        body: {
          email: form.email,
          first_name: form.first_name,
          last_name: form.last_name,
          reference_number: refNum,
          course_name: form.course_name,
          submitted_at: submittedAt,
        },
      }).catch(err => console.error('[ApplyPage] Email send failed:', err));
    } catch (err: any) {
      console.error('[ApplyPage] Supabase insert failed:', err);
      toast({
        title: 'Submission failed',
        description: err?.message || 'Could not submit your application. Please check your connection and try again.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };


  if (submitted) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center animate-fadeIn">
        <div className="w-20 h-20 mx-auto mb-6 bg-emerald-100 rounded-full flex items-center justify-center">
          <CheckCircle className="text-emerald-600" size={40} />
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-2">Application Submitted!</h1>
        <p className="text-muted-foreground mb-4">Your application has been received. Keep your reference number for tracking.</p>
        <div className="bg-card border border-border rounded-lg p-4 inline-block">
          <p className="text-xs text-muted-foreground mb-1">Reference Number</p>
          <p className="text-xl font-bold text-primary">{refNumber}</p>
        </div>
        <p className="text-xs text-muted-foreground mt-6">You will receive a notification once your application is reviewed.</p>
        <button
          onClick={() => navigate('/admissions')}
          className="mt-4 inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-all"
        >
          <Search size={14} /> Track Your Application
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-4 sm:py-8 px-2 sm:px-4 animate-fadeIn font-sans">
      <SEOHead
        title="Apply Now | Oxford Skills Center of Technology"
        description="Submit your application to Oxford Skills Center of Technology. Apply online for bachelor degrees, master degrees, diplomas, certificates and professional training programmes."
        path="/apply"
        imageUrl="https://images.unsplash.com/photo-1523050854058-8df90110c476?auto=format&fit=crop&q=80&w=1200"
        imageAlt="Apply Online to Oxford Skills Center of Technology – Start Your University Application Today"
      />
      {/* Header */}
      <div className="bg-slate-900 rounded-t-xl p-4 sm:p-6 text-white flex flex-col items-center text-center gap-2 sm:gap-3">
        <img src={oxfordLogo} alt="Oxford Skills Center of Technology logo" className="h-12 sm:h-16 md:h-20 w-auto object-contain drop-shadow-md" />
        <div>
          <h1 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight">Student Application Form</h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1">Oxford Skills Center of Technology LTD</p>
        </div>
      </div>

      {agentCode && (
        <div className="mt-3 mb-1 px-4 py-2 rounded-md bg-primary/10 border border-primary/20 text-xs text-primary text-center">
          Submitting on behalf of agent <span className="font-mono font-bold">{agentCode}</span> — this student will be linked to your commission ledger.
        </div>
      )}


      <form ref={formRef} onSubmit={handleSubmit} className="bg-card border border-t-0 border-border rounded-b-xl p-3 sm:p-6 space-y-6 sm:space-y-8">
        {/* 1. Personal Information */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4 border-b border-border pb-2">{SECTIONS[0]}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Title</label>
              <select name="title" value={form.title} onChange={handleChange} className={selectClass}>
                <option value="">Select...</option>
                <option>Mr</option><option>Mrs</option><option>Ms</option><option>Dr</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Gender</label>
              <select name="gender" value={form.gender} onChange={handleChange} className={selectClass}>
                <option value="">Select...</option>
                <option>Male</option><option>Female</option><option>Other</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>First Name *</label>
              <input name="first_name" value={form.first_name} onChange={handleChange} className={inputClass} required />
            </div>
            <div>
              <label className={labelClass}>Last Name *</label>
              <input name="last_name" value={form.last_name} onChange={handleChange} className={inputClass} required />
            </div>
            <div>
              <label className={labelClass}>Date of Birth</label>
              <DateOfBirthInput value={form.date_of_birth} onChange={(v) => setForm((p) => ({ ...p, date_of_birth: v }))} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Country of Birth</label>
              <CountrySelect name="country_of_birth" value={form.country_of_birth} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Nationality</label>
              <NationalitySelect name="nationality" value={form.nationality} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Passport Number</label>
              <input name="passport_number" value={form.passport_number} onChange={handleChange} className={inputClass} />
            </div>
          </div>
        </section>

        {/* 2. Guardian */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4 border-b border-border pb-2">{SECTIONS[1]}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Guardian Name</label>
              <input name="guardian_name" value={form.guardian_name} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Relationship</label>
              <input name="guardian_relationship" value={form.guardian_relationship} onChange={handleChange} className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Guardian Phone</label>
              <input name="guardian_phone" value={form.guardian_phone} onChange={handleChange} className={inputClass} />
            </div>
          </div>
        </section>

        {/* 3. Contact Information */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4 border-b border-border pb-2">{SECTIONS[2]}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className={labelClass}>Address</label>
              <input name="address" value={form.address} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>City</label>
              <input name="city" value={form.city} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Postcode</label>
              <input name="postcode" value={form.postcode} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Country</label>
              <input name="country" value={form.country} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Phone</label>
              <input name="phone" value={form.phone} onChange={handleChange} className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Email *</label>
              <input type="email" name="email" value={form.email} onChange={handleChange} className={inputClass} required />
            </div>
          </div>
        </section>

        {/* 4. Programme Details */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4 border-b border-border pb-2">{SECTIONS[3]}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Visa Required?</label>
              <select name="visa_required" value={form.visa_required} onChange={handleChange} className={selectClass}>
                <option value="">Select...</option>
                <option>Yes</option><option>No</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Living in UK?</label>
              <select name="living_in_uk" value={form.living_in_uk} onChange={handleChange} className={selectClass}>
                <option value="">Select...</option>
                <option>Yes</option><option>No</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Intake / Semester</label>
              <input name="intake_semester" value={form.intake_semester} readOnly className={`${inputClass} bg-muted cursor-not-allowed`} />
            </div>
            <div>
              <label className={labelClass}>Mode of Study</label>
              <select name="mode_of_study" value={form.mode_of_study} onChange={handleChange} className={selectClass}>
                <option value="">Select...</option>
                <option>Full-Time</option><option>Part-Time</option><option>Online</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Course Name *</label>
              <CourseCombobox
                value={form.course_name}
                onSelect={(c) =>
                  setForm((p) => ({
                    ...p,
                    course_name: c.title,
                    course_duration: c.duration,
                    course_level: c.level,
                    course_code: c.code,
                  }))
                }
                placeholder="Search across Degrees, Diplomas, Certificates, Trainings, Short Courses..."
              />
              {form.course_code && (
                <p className="text-[10px] text-muted-foreground mt-1">
                  Code: <span className="font-mono">{form.course_code}</span> · Level: {form.course_level}
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Duration</label>
              <input
                name="course_duration"
                value={form.course_duration}
                readOnly
                placeholder="Auto-filled when you select a course"
                className={`${inputClass} bg-muted cursor-not-allowed`}
              />
            </div>
          </div>
        </section>

        {/* 5. Educational Background */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4 border-b border-border pb-2">{SECTIONS[4]}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Highest Qualification</label>
              <input name="highest_qualification" value={form.highest_qualification} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Institute Name</label>
              <input name="institute_name" value={form.institute_name} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Marks / GPA</label>
              <input name="marks_gpa" value={form.marks_gpa} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Year of Completion</label>
              <input name="year_of_completion" value={form.year_of_completion} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>English Proficiency</label>
              <select name="english_proficiency" value={form.english_proficiency} onChange={handleChange} className={selectClass}>
                <option value="">Select...</option>
                <option>IELTS</option><option>TOEFL</option><option>PTE</option><option>Other</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Funding Source</label>
              <input name="funding_source" value={form.funding_source} onChange={handleChange} className={inputClass} />
            </div>
          </div>
        </section>

        {/* 6. Documents Upload */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4 border-b border-border pb-2">{SECTIONS[5]}</h2>
          <p className="text-xs text-muted-foreground mb-6">Please upload clear scanned copies (PDF, JPG, PNG). Max file size 5MB each.</p>

          {/* A. Academic Transcripts & Degrees */}
          <h3 className="text-sm font-bold text-primary mb-3">A. Academic Transcripts & Degrees</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            {[
              { key: 'matriculation', label: 'Matriculation / O-Levels / SSC' },
              { key: 'intermediate', label: 'Intermediate / A-Levels / HSSC' },
              { key: 'bachelors_transcript', label: "Bachelor's Degree / Transcript" },
              { key: 'masters_transcript', label: "Master's Degree / Transcript" },
              { key: 'phd_doctorate', label: 'Ph.D / Doctorate' },
              { key: 'other_degrees', label: 'Other Degrees / Diplomas' },
              { key: 'bed', label: 'B.Ed (Bachelor of Education)' },
              { key: 'med', label: 'M.Ed (Master of Education)' },
            ].map(doc => (
              <div key={doc.key}>
                <label className={labelClass}>{doc.label}</label>
                <label className="flex items-center gap-2 border border-dashed border-border rounded-md p-3 cursor-pointer hover:border-primary transition-colors bg-background">
                  <Upload size={14} className="text-muted-foreground shrink-0" />
                  <span className="text-xs text-muted-foreground truncate">
                    {files[doc.key]?.name || 'Choose file...'}
                  </span>
                  <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleFile(doc.key, e.target.files?.[0] || null)} />
                </label>
              </div>
            ))}
          </div>

          {/* B. Professional Documents */}
          <h3 className="text-sm font-bold text-primary mb-3">B. Professional Documents</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            {[
              { key: 'professional_qualifications', label: 'Professional Qualifications / Certificates' },
              { key: 'cv_resume', label: 'CV / Resume (Mandatory)' },
            ].map(doc => (
              <div key={doc.key}>
                <label className={labelClass}>{doc.label}</label>
                <label className="flex items-center gap-2 border border-dashed border-border rounded-md p-3 cursor-pointer hover:border-primary transition-colors bg-background">
                  <Upload size={14} className="text-muted-foreground shrink-0" />
                  <span className="text-xs text-muted-foreground truncate">
                    {files[doc.key]?.name || 'Choose file...'}
                  </span>
                  <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={(e) => handleFile(doc.key, e.target.files?.[0] || null)} />
                </label>
              </div>
            ))}
          </div>

          {/* C. Personal & Identification */}
          <h3 className="text-sm font-bold text-primary mb-3">C. Personal & Identification</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { key: 'passport_photo', label: 'Passport Size Picture (Blue/White Background)' },
              { key: 'national_id', label: 'National Identification Card' },
              { key: 'passport_copy', label: 'Passport Copy (Valid for at least 6 months)' },
              { key: 'domicile_proof', label: 'Domicile / Residency Proof' },
              { key: 'birth_certificate', label: 'Birth Certificate (long form if applicable)' },
              { key: 'driving_licence', label: 'Driving Licence (if applicable)' },
              { key: 'english_certificate', label: 'English Language Test Report (IELTS/PTE)' },
            ].map(doc => (
              <div key={doc.key}>
                <label className={labelClass}>{doc.label}</label>
                <label className="flex items-center gap-2 border border-dashed border-border rounded-md p-3 cursor-pointer hover:border-primary transition-colors bg-background">
                  <Upload size={14} className="text-muted-foreground shrink-0" />
                  <span className="text-xs text-muted-foreground truncate">
                    {files[doc.key]?.name || 'Choose file...'}
                  </span>
                  <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => handleFile(doc.key, e.target.files?.[0] || null)} />
                </label>
              </div>
            ))}
          </div>
        </section>

        {/* 7. Declaration */}
        <section>
          <h2 className="text-lg font-bold text-foreground mb-4 border-b border-border pb-2">{SECTIONS[6]}</h2>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={declaration}
              onChange={(e) => setDeclaration(e.target.checked)}
              className="mt-1 rounded border-border"
            />
            <span className="text-sm text-muted-foreground leading-relaxed">
              I hereby declare that the information provided is true and correct. I agree to the terms and conditions of Oxford Skills Center of Technology LTD.
            </span>
          </label>
        </section>

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[48px] py-3 rounded-md bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {submitting ? <><Loader size={16} className="animate-spin" /> Submitting...</> : 'Submit Application'}
        </button>
      </form>
    </div>
  );
};

export default ApplyPage;
