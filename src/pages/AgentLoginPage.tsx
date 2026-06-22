import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Handshake, KeyRound, Lock, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import SEOHead from '@/components/shared/SEOHead';

const AgentLoginPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [agentId, setAgentId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Recovery session handling for first-time portal setup
  const [hasRecoverySession, setHasRecoverySession] = useState<boolean | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setHasRecoverySession(true);
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      const hash = window.location.hash;
      const isRecovery = hash.includes('type=recovery') || hash.includes('access_token');
      setHasRecoverySession(isRecovery && !!session);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agentId || !password) {
      toast({ title: 'Please enter your Agent ID and password', variant: 'destructive' });
      return;
    }
    setSubmitting(true);

    // Look up the email associated with this agent code
    const { data: agentApps, error: lookupErr } = await supabase
      .from('agent_applications')
      .select('email')
      .eq('agent_code', agentId.trim().toUpperCase())
      .eq('status', 'approved')
      .limit(1) as any;

    if (lookupErr || !agentApps || agentApps.length === 0) {
      setSubmitting(false);
      toast({ title: 'Invalid Agent ID', description: 'No approved agent found with this ID.', variant: 'destructive' });
      return;
    }

    const email = agentApps[0].email;

    // Sign in with the looked-up email
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setSubmitting(false);

    if (error) {
      toast({ title: 'Login failed', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Welcome back, Agent!' });
      navigate('/agents/portal');
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast({ title: 'Password must be at least 6 characters', variant: 'destructive' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: 'Passwords do not match', variant: 'destructive' });
      return;
    }
    setUpdatingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setUpdatingPassword(false);
    if (error) {
      toast({ title: 'Could not update password', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Password updated', description: 'You can now sign in with your new password.' });
      // Strip recovery hash so Supabase does not re-trigger recovery mode
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      navigate('/agents/portal', { replace: true });
    }
  };

  // If the user arrived via a Supabase recovery link, show the password-setup UI
  if (hasRecoverySession) {
    return (
      <div className="animate-fadeIn min-h-[60vh] flex items-center justify-center px-4">
        <SEOHead title="Agent Portal Setup" description="Set your secure Agent Portal password for Oxford Skills Center of Technology." />
        <Card className="w-full max-w-md">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <ShieldCheck className="w-8 h-8 text-primary" />
            </div>
            <CardTitle className="text-2xl">Set Your Password</CardTitle>
            <p className="text-sm text-muted-foreground">
              Create a secure password to finish activating your Agent Portal.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSetPassword} className="space-y-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Lock className="w-4 h-4" /> New Password
                </Label>
                <div className="relative">
                  <Input
                    type={showNewPassword ? 'text' : 'password'}
                    minLength={6}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Create a strong password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Lock className="w-4 h-4" /> Confirm Password
                </Label>
                <Input
                  type={showNewPassword ? 'text' : 'password'}
                  minLength={6}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  required
                />
              </div>
              <Button type="submit" disabled={updatingPassword} className="w-full">
                {updatingPassword ? 'Saving…' : 'Finish Portal Setup'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="animate-fadeIn min-h-[60vh] flex items-center justify-center px-4">
      <SEOHead title="Agent Login" description="Secure login for authorised recruitment agents of Oxford Skills Center of Technology." />
      
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Handshake className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">Agent Portal Login</CardTitle>
          <p className="text-sm text-muted-foreground">
            Enter your Agent ID and password provided by the admin.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <KeyRound className="w-4 h-4" /> Agent ID
              </Label>
              <Input
                value={agentId}
                onChange={e => setAgentId(e.target.value.toUpperCase())}
                placeholder="e.g. OSCT-ABCD-1234"
                className="font-mono tracking-wider"
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Lock className="w-4 h-4" /> Password
              </Label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Signing in…' : 'Sign In to Agent Portal'}
            </Button>
          </form>
          <p className="text-xs text-muted-foreground text-center mt-4">
            Don't have an Agent ID? Contact the admin at{' '}
            <a href="mailto:agent@oxfordskillscenter.co.uk" className="text-primary underline">
              agent@oxfordskillscenter.co.uk
            </a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default AgentLoginPage;
