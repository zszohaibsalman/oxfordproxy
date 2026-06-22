import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Handshake, ArrowRight, LogIn } from 'lucide-react';
import SEOHead from '@/components/shared/SEOHead';

const AgentRegisterPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    company_name: '',
    email: '',
    password: '',
    phone: '',
    country: '',
    website: '',
    experience_years: '',
    message: '',
  });

  // If already signed in, skip straight to portal
  useEffect(() => {
    if (user) navigate('/agents/portal', { replace: true });
  }, [user, navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.password || !form.first_name || !form.company_name) {
      toast({ title: 'Please complete required fields', variant: 'destructive' });
      return;
    }
    if (form.password.length < 8) {
      toast({ title: 'Password must be at least 8 characters', variant: 'destructive' });
      return;
    }
    setSubmitting(true);

    // Build the application row up-front so we can persist & retry if needed.
    const buildAppRow = (uid: string | null) => ({
      user_id: uid,
      company_name: form.company_name,
      contact_person: `${form.first_name} ${form.last_name}`.trim(),
      email: form.email,
      phone: form.phone,
      country: form.country,
      website: form.website,
      experience_years: form.experience_years,
      message: form.message,
      onboarding_status: 'kyc_pending',
      portal_status: 'pending',
    });

    // Stash form data so AuthCallbackPage / portal can insert it after
    // email confirmation if no session is created right now.
    try {
      localStorage.setItem('pending_agent_application', JSON.stringify(buildAppRow(null)));
    } catch {}

    // 1. Native Supabase Auth signup — route confirmation through our callback.
    const { data: signupData, error: signupError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        emailRedirectTo: `${window.location.origin}/#/auth/callback`,
        data: {
          first_name: form.first_name,
          last_name: form.last_name,
          role: 'agent',
        },
      },
    });

    if (signupError) {
      setSubmitting(false);
      try { localStorage.removeItem('pending_agent_application'); } catch {}
      toast({ title: 'Sign-up failed', description: signupError.message, variant: 'destructive' });
      return;
    }

    // 2. Try to obtain a live session (works when email confirmation is OFF).
    let activeUserId = signupData.user?.id ?? null;
    let haveSession = !!signupData.session;
    if (!haveSession) {
      const { data: signInData } = await supabase.auth.signInWithPassword({
        email: form.email,
        password: form.password,
      });
      if (signInData?.session) {
        haveSession = true;
        activeUserId = signInData.user?.id ?? activeUserId;
      }
    }

    // 3. If we have a session, insert immediately and clear the stash.
    if (haveSession && activeUserId) {
      const { error: appError } = await supabase
        .from('agent_applications')
        .insert(buildAppRow(activeUserId) as any);
      setSubmitting(false);
      if (appError) {
        toast({ title: 'Application could not be saved', description: appError.message, variant: 'destructive' });
        return;
      }
      try { localStorage.removeItem('pending_agent_application'); } catch {}
      toast({
        title: 'Welcome aboard!',
        description: 'Your account is created. Continue with Phase 2: KYC document upload.',
      });
      navigate('/agents/portal', { replace: true });
      return;
    }

    // 4. No session yet — email confirmation is required. Keep the stash;
    //    AuthCallbackPage will insert it once the user clicks the link.
    setSubmitting(false);
    toast({
      title: 'Check your inbox',
      description: 'Click the confirmation link in your email to activate your account and start Phase 2 (KYC).',
    });
  };

  return (
    <div className="animate-fadeIn pb-12 font-sans max-w-2xl mx-auto px-4">
      <SEOHead
        title="Agent Registration | Oxford Skills Center"
        description="Register as an authorised recruitment agent and access the 6-phase onboarding portal."
      />

      <div className="text-center mb-6 pt-6">
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full mb-3">
          <Handshake className="w-5 h-5" />
          <span className="font-semibold text-sm">Phase 1 · Agent Registration</span>
        </div>
        <h1 className="text-3xl font-bold text-foreground">Become an Authorised Agent</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Create your secure account to unlock the 6-phase onboarding dashboard.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create your agent account</CardTitle>
          <CardDescription>You'll be taken straight to Phase 2 (KYC) after sign-up.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>First Name *</Label>
                <Input name="first_name" value={form.first_name} onChange={handleChange} required />
              </div>
              <div className="space-y-2">
                <Label>Last Name</Label>
                <Input name="last_name" value={form.last_name} onChange={handleChange} />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>Company / Agency Name *</Label>
                <Input name="company_name" value={form.company_name} onChange={handleChange} required />
              </div>
              <div className="space-y-2">
                <Label>Email *</Label>
                <Input name="email" type="email" value={form.email} onChange={handleChange} required />
              </div>
              <div className="space-y-2">
                <Label>Password *</Label>
                <Input name="password" type="password" value={form.password} onChange={handleChange} minLength={8} required />
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input name="phone" value={form.phone} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <Label>Country</Label>
                <Input name="country" value={form.country} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <Label>Website</Label>
                <Input name="website" value={form.website} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <Label>Years of Experience</Label>
                <Input name="experience_years" value={form.experience_years} onChange={handleChange} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Why do you want to partner with us?</Label>
              <Textarea name="message" value={form.message} onChange={handleChange} rows={3} />
            </div>
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Creating your account…' : (
                <>Create Account & Continue to Phase 2 <ArrowRight className="w-4 h-4 ml-1" /></>
              )}
            </Button>
            <button
              type="button"
              onClick={() => navigate('/agents/login')}
              className="w-full text-sm text-muted-foreground hover:text-primary flex items-center justify-center gap-1"
            >
              <LogIn className="w-3.5 h-3.5" /> Already registered? Sign in to the Agent Portal
            </button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentRegisterPage;
