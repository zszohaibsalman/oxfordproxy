import { useState, useEffect, useCallback, memo, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import SEOHead from '@/components/shared/SEOHead';
import {
  User, Phone, FileText, Calendar, Mail, Lock,
  MapPin, Eye, EyeOff, Users, Globe, Heart, Droplet, BookOpen, CheckCircle,
} from 'lucide-react';
import oxfordLogo from '@/assets/oxford-logo.png';

const initialForm = {
  first_name: '',
  last_name: '',
  father_name: '',
  mother_name: '',
  email: '',
  phone: '',
  date_of_birth: '',
  gender: '',
  marital_status: '',
  nationality: '',
  country: '',
  address: '',
  postal_code: '',
  passport_number: '',
  last_qualification: '',
  blood_group: '',
  religion: '',
  password: '',
};

const InputWithIcon = memo(({
  id, icon: Icon, autoComplete, ...props
}: { id: string; icon: any } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div className="relative">
    <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
    <Input id={id} {...props} autoComplete={autoComplete ?? 'off'} className="pl-9" />
  </div>
));
InputWithIcon.displayName = 'InputWithIcon';

const AuthPage = () => {
  const { user, signIn, signUp, loading, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const redirect = searchParams.get('redirect');
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';

  const [tab, setTab] = useState<string>(initialMode);
  const [signinEmail, setSigninEmail] = useState('');
  const [signinPassword, setSigninPassword] = useState('');
  const [showSigninPwd, setShowSigninPwd] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [justSignedUp, setJustSignedUp] = useState(false);
  const getPostLoginPath = async (admin: boolean): Promise<string> => {
    const { resolvePostLoginPath } = await import('@/utils/agentRouting');
    const resolved = await resolvePostLoginPath({
      userId: user?.id,
      email: user?.email ?? signinEmail,
      metadata: user?.user_metadata,
      isAdmin: admin,
      fallback: redirect || '/dashboard',
    });
    // If admin and no explicit redirect (or redirect was student dashboard), prefer /admin
    if (admin && (!redirect || redirect === '/dashboard')) return '/admin';
    return resolved;
  };

  const hasRedirectedRef = useRef(false);
  useEffect(() => {
    if (loading || !user || hasRedirectedRef.current) return;
    hasRedirectedRef.current = true;
    getPostLoginPath(isAdmin).then((path) => navigate(path, { replace: true }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isAdmin, loading]);



  const set = useCallback(<K extends keyof typeof initialForm>(k: K, v: string) =>
    setForm(prev => ({ ...prev, [k]: v })), []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const { error, isAdmin: signedInAsAdmin } = await signIn(signinEmail, signinPassword);
    setSubmitting(false);
    if (error) {
      toast({ title: 'Sign in failed', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Welcome back!' });
      const path = await getPostLoginPath(Boolean(signedInAsAdmin));
      navigate(path, { replace: true });
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.first_name || !form.last_name || !form.email || !form.phone || !form.gender || !form.password) {
      toast({ title: 'Please complete required fields', variant: 'destructive' });
      return;
    }
    if (form.password.length < 6) {
      toast({ title: 'Password must be at least 6 characters', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    const { error } = await signUp(form.email, form.password, form.first_name, form.last_name, {
      phone: form.phone,
      passport_number: form.passport_number,
      date_of_birth: form.date_of_birth,
      nationality: form.nationality,
      father_name: form.father_name,
      mother_name: form.mother_name,
      gender: form.gender,
      marital_status: form.marital_status,
      last_qualification: form.last_qualification,
      postal_code: form.postal_code,
      country: form.country,
      blood_group: form.blood_group,
      religion: form.religion,
      address: form.address,
    });
    setSubmitting(false);
    if (error) {
      toast({ title: 'Sign up failed', description: error.message, variant: 'destructive' });
    } else {
      toast({
        title: 'Account created',
        description: 'Please check your email to confirm your account.',
      });
      setJustSignedUp(true);
      setTab('signin');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-muted/40 to-background py-10 px-4">
      <SEOHead
        title="Sign In or Create Account | Oxford Skills Center"
        description="Sign in or create an Oxford Skills Center of Technology account to apply, track your application, and access student services."
      />

      <div className="w-full max-w-xl bg-card border border-border rounded-2xl shadow-lg overflow-hidden">
        {/* Header */}
        <div className="bg-primary text-primary-foreground py-8 px-6 text-center">
          <img
            src={oxfordLogo}
            alt="Oxford Skills Center"
            className="h-16 w-auto mx-auto mb-3 object-contain"
          />
          <h1 className="text-2xl font-bold">
            {tab === 'signup' ? 'Create Account' : 'Welcome Back'}
          </h1>
          <p className="text-sm opacity-90 mt-1">
            {tab === 'signup' ? 'Register as a new student' : 'Sign in to your OSCT account'}
          </p>
        </div>

        <div className="p-6">
          <Tabs value={tab} onValueChange={setTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            {/* SIGN IN */}
            <TabsContent value="signin">
              {justSignedUp ? (
                <div className="text-center space-y-5 py-6">
                  <div className="w-16 h-16 mx-auto rounded-full bg-green-100 flex items-center justify-center">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                  </div>
                  <div className="space-y-2">
                    <h2 className="text-xl font-semibold text-foreground">Verify your email</h2>
                    <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                      We have sent a verification email to <strong className="text-foreground">{form.email}</strong>.
                      Please check your inbox and click the verification link to activate your account.
                      Once verified, come back and sign in here.
                    </p>
                  </div>
                  <Button
                    type="button"
                    className="w-full"
                    onClick={() => setJustSignedUp(false)}
                  >
                    Go to Sign In
                  </Button>
                </div>
              ) : (
              <form onSubmit={handleSignIn} className="space-y-4" autoComplete="off">
                <div className="space-y-1.5">
                  <Label htmlFor="signin-email">Email *</Label>
                  <InputWithIcon
                    id="signin-email"
                    icon={Mail}
                    type="email"
                    placeholder="you@example.com"
                    value={signinEmail}
                    onChange={e => setSigninEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="signin-password">Password *</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="signin-password"
                      type={showSigninPwd ? 'text' : 'password'}
                      value={signinPassword}
                      onChange={e => setSigninPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                      className="pl-9 pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSigninPwd(s => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label="Toggle password visibility"
                    >
                      {showSigninPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? 'Signing in…' : 'Sign In'}
                </Button>

                <div className="rounded-lg border border-border bg-muted/40 p-4 text-center space-y-2">
                  <p className="text-sm font-medium text-foreground">New User here? You need to sign up first!</p>
                  <p className="text-xs text-muted-foreground">
                    Create an account to access the Student Portal, Online Transactions, Dashboard and more.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => setTab('signup')}
                  >
                    Create Your Account →
                  </Button>
                </div>

                <div className="text-center">
                  <Link to="/forgot-password" className="text-sm text-primary hover:underline">
                    Forgot your password?
                  </Link>
                </div>

                <div className="text-center text-sm text-muted-foreground space-y-1">
                  <p>
                    Don't have an account?{' '}
                    <button type="button" onClick={() => setTab('signup')} className="text-primary font-medium hover:underline">
                      Sign Up
                    </button>
                  </p>
                  <p>
                    Can't access your email?{' '}
                    <Link to="/support?topic=account-recovery" className="text-primary font-medium hover:underline">
                      Recover Account
                    </Link>
                  </p>
                </div>
              </form>
              )}
            </TabsContent>

            {/* SIGN UP */}
            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4" autoComplete="off">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="first_name">First Name *</Label>
                    <InputWithIcon id="first_name" icon={User} placeholder="John" value={form.first_name} onChange={e => set('first_name', e.target.value)} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="last_name">Last Name *</Label>
                    <InputWithIcon id="last_name" icon={User} placeholder="Doe" value={form.last_name} onChange={e => set('last_name', e.target.value)} required />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="father_name">Father's Name</Label>
                  <InputWithIcon id="father_name" icon={User} placeholder="Father's name" value={form.father_name} onChange={e => set('father_name', e.target.value)} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone">Contact Number *</Label>
                  <InputWithIcon id="phone" icon={Phone} placeholder="+1 234 567 8900" value={form.phone} onChange={e => set('phone', e.target.value)} required />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="passport_number">Passport Number</Label>
                    <InputWithIcon id="passport_number" icon={FileText} placeholder="AB1234567" value={form.passport_number} onChange={e => set('passport_number', e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="date_of_birth">Date of Birth</Label>
                    <InputWithIcon id="date_of_birth" icon={Calendar} type="date" value={form.date_of_birth} onChange={e => set('date_of_birth', e.target.value)} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mother_name">Mother's Name</Label>
                  <InputWithIcon id="mother_name" icon={User} placeholder="Mother's name" value={form.mother_name} onChange={e => set('mother_name', e.target.value)} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="gender">Gender *</Label>
                    <Select value={form.gender} onValueChange={v => set('gender', v)}>
                      <SelectTrigger id="gender"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Male">Male</SelectItem>
                        <SelectItem value="Female">Female</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="marital_status">Marital Status</Label>
                    <Select value={form.marital_status} onValueChange={v => set('marital_status', v)}>
                      <SelectTrigger id="marital_status"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Single">Single</SelectItem>
                        <SelectItem value="Married">Married</SelectItem>
                        <SelectItem value="Divorced">Divorced</SelectItem>
                        <SelectItem value="Widowed">Widowed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="last_qualification">Last Qualification</Label>
                  <InputWithIcon id="last_qualification" icon={BookOpen} placeholder="e.g. Bachelor's in Computer Science" value={form.last_qualification} onChange={e => set('last_qualification', e.target.value)} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="address">Residential Address</Label>
                  <Textarea id="address" placeholder="Full address" value={form.address} onChange={e => set('address', e.target.value)} rows={2} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="postal_code">Postal Code</Label>
                    <InputWithIcon id="postal_code" icon={MapPin} placeholder="e.g. SW1 1AA" value={form.postal_code} onChange={e => set('postal_code', e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="nationality">Nationality</Label>
                    <InputWithIcon id="nationality" icon={Globe} placeholder="e.g. British" value={form.nationality} onChange={e => set('nationality', e.target.value)} />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="country">Country</Label>
                    <InputWithIcon id="country" icon={Globe} placeholder="e.g. United Kingdom" value={form.country} onChange={e => set('country', e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="blood_group">Blood Group</Label>
                    <Select value={form.blood_group} onValueChange={v => set('blood_group', v)}>
                      <SelectTrigger id="blood_group"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(b => (
                          <SelectItem key={b} value={b}>{b}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="religion">Religion</Label>
                  <InputWithIcon id="religion" icon={Heart} placeholder="e.g. Islam, Christianity" value={form.religion} onChange={e => set('religion', e.target.value)} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email">Email *</Label>
                  <InputWithIcon id="email" icon={Mail} type="email" placeholder="you@example.com" value={form.email} onChange={e => set('email', e.target.value)} required />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password">Password *</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPwd ? 'text' : 'password'}
                      minLength={6}
                      placeholder="At least 6 characters"
                      value={form.password}
                      onChange={e => set('password', e.target.value)}
                      required
                      autoComplete="new-password"
                      className="pl-9 pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd(s => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label="Toggle password visibility"
                    >
                      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? 'Creating account…' : 'Create Account'}
                </Button>

                <div className="text-center space-y-1.5 pt-1">
                  <p className="text-sm text-muted-foreground">
                    Already have an account?{' '}
                    <button type="button" onClick={() => setTab('signin')} className="text-primary font-medium hover:underline">
                      Sign In
                    </button>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    By creating an account you agree to our{' '}
                    <Link to="/terms" className="underline">Terms</Link> and{' '}
                    <Link to="/privacy-policy" className="underline">Privacy Policy</Link>.
                  </p>
                </div>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
