import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { CheckCircle, Loader2, GraduationCap, Users } from 'lucide-react';

const GRADUATION_YEARS = Array.from({ length: 30 }, (_, i) => String(2025 - i));

const COUNTRIES = [
  'United Kingdom', 'Nigeria', 'Ghana', 'Kenya', 'India', 'Pakistan', 'Bangladesh',
  'United States', 'Canada', 'Australia', 'South Africa', 'Uganda', 'Tanzania',
  'Zambia', 'Zimbabwe', 'Malaysia', 'UAE', 'Saudi Arabia', 'Other'
];

type FormState = {
  first_name: string;
  last_name: string;
  email: string;
  graduation_year: string;
  course_studied: string;
  current_role: string;
  current_company: string;
  country: string;
  linkedin_url: string;
  willing_to_mentor: boolean;
  share_story: string;
};

const EMPTY: FormState = {
  first_name: '', last_name: '', email: '',
  graduation_year: '', course_studied: '',
  current_role: '', current_company: '', country: '',
  linkedin_url: '', willing_to_mentor: false, share_story: '',
};

export default function AlumniRegistrationForm() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const set = (key: keyof FormState, value: string | boolean) =>
    setForm(prev => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.first_name || !form.last_name || !form.email || !form.graduation_year || !form.course_studied) {
      setError('Please fill in all required fields.');
      return;
    }
    setError('');
    setSubmitting(true);
    const { error: dbErr } = await (supabase.from('alumni_registrations').insert([form]) as any);
    setSubmitting(false);
    if (dbErr) {
      setError('Something went wrong. Please try again.');
    } else {
      setSubmitted(true);
    }
  };

  if (submitted) {
    return (
      <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-10 text-center flex flex-col items-center gap-4 max-w-lg mx-auto">
        <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
          <CheckCircle size={32} className="text-emerald-600" />
        </div>
        <h3 className="text-lg font-bold text-foreground">Welcome back!</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Thank you for reconnecting with OSCT. We've received your registration and a member of the alumni team will be in touch soon.
        </p>
        <Button variant="outline" size="sm" onClick={() => setSubmitted(false)} className="mt-2 text-xs">
          Submit another response
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-slate-900 px-6 py-5 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
          <GraduationCap size={18} className="text-white" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white">Alumni Registration</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">Reconnect with your OSCT community</p>
        </div>
      </div>

      <div className="p-6 space-y-5">
        {/* Personal Info */}
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-3">Personal Information</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-[11px] font-semibold mb-1 block">First Name <span className="text-destructive">*</span></Label>
              <Input value={form.first_name} onChange={e => set('first_name', e.target.value)} placeholder="Jane" className="h-9 text-sm" required />
            </div>
            <div>
              <Label className="text-[11px] font-semibold mb-1 block">Last Name <span className="text-destructive">*</span></Label>
              <Input value={form.last_name} onChange={e => set('last_name', e.target.value)} placeholder="Smith" className="h-9 text-sm" required />
            </div>
            <div className="sm:col-span-2">
              <Label className="text-[11px] font-semibold mb-1 block">Email Address <span className="text-destructive">*</span></Label>
              <Input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="jane.smith@example.com" className="h-9 text-sm" required />
            </div>
          </div>
        </div>

        {/* Academic Info */}
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-3">Academic Background</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-[11px] font-semibold mb-1 block">Graduation Year <span className="text-destructive">*</span></Label>
              <select
                value={form.graduation_year}
                onChange={e => set('graduation_year', e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                required
              >
                <option value="">Select year…</option>
                {GRADUATION_YEARS.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-[11px] font-semibold mb-1 block">Country <span className="text-destructive">*</span> (current)</Label>
              <select
                value={form.country}
                onChange={e => set('country', e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select country…</option>
                {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <Label className="text-[11px] font-semibold mb-1 block">Course / Programme Studied <span className="text-destructive">*</span></Label>
              <Input value={form.course_studied} onChange={e => set('course_studied', e.target.value)} placeholder="e.g. BSc (Hons) Computing" className="h-9 text-sm" required />
            </div>
          </div>
        </div>

        {/* Career Info */}
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-3">Current Career</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-[11px] font-semibold mb-1 block">Job Title / Role</Label>
              <Input value={form.current_role} onChange={e => set('current_role', e.target.value)} placeholder="e.g. Software Engineer" className="h-9 text-sm" />
            </div>
            <div>
              <Label className="text-[11px] font-semibold mb-1 block">Company / Organisation</Label>
              <Input value={form.current_company} onChange={e => set('current_company', e.target.value)} placeholder="e.g. Google" className="h-9 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <Label className="text-[11px] font-semibold mb-1 block">LinkedIn Profile URL</Label>
              <Input type="url" value={form.linkedin_url} onChange={e => set('linkedin_url', e.target.value)} placeholder="https://linkedin.com/in/your-profile" className="h-9 text-sm" />
            </div>
          </div>
        </div>

        {/* Mentorship & Story */}
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-3">Community</p>
          <div className="space-y-3">
            <label className="flex items-start gap-3 cursor-pointer group">
              <div className="mt-0.5">
                <input
                  type="checkbox"
                  checked={form.willing_to_mentor}
                  onChange={e => set('willing_to_mentor', e.target.checked)}
                  className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
                />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <Users size={13} className="text-primary" /> I'm willing to be a mentor
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Give back by sharing your experience with current students and recent graduates.
                </p>
              </div>
            </label>

            <div>
              <Label className="text-[11px] font-semibold mb-1 block">Share Your Story (optional)</Label>
              <Textarea
                value={form.share_story}
                onChange={e => set('share_story', e.target.value)}
                placeholder="Tell us what you've been up to since graduating — your story may inspire future OSCT students…"
                rows={4}
                className="text-sm resize-none"
              />
            </div>
          </div>
        </div>

        {error && (
          <p className="text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">{error}</p>
        )}

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? <><Loader2 size={14} className="animate-spin mr-2" /> Submitting…</> : 'Register as OSCT Alumni'}
        </Button>

        <p className="text-[10px] text-center text-muted-foreground">
          Your information is kept private and used only to manage the alumni community.
        </p>
      </div>
    </form>
  );
}
