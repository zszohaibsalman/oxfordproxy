import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import SEOHead from '@/components/shared/SEOHead';
import { Lock, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import oxfordLogo from '@/assets/oxford-logo.png';

const ResetPasswordPage = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hasSession, setHasSession] = useState<boolean | null>(null);

  useEffect(() => {
    // Supabase auto-handles the recovery token from the URL hash and emits a session
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || session) setHasSession(true);
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      setHasSession(!!session);
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return toast({ title: 'Password must be at least 6 characters', variant: 'destructive' });
    if (password !== confirm) return toast({ title: 'Passwords do not match', variant: 'destructive' });
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) toast({ title: 'Could not update password', description: error.message, variant: 'destructive' });
    else {
      toast({ title: 'Password updated', description: 'You can now sign in with your new password.' });
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      navigate('/auth', { replace: true });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-muted/40 to-background py-10 px-4">
      <SEOHead title="Reset Password | Oxford Skills Center" description="Set a new password for your Oxford Skills Center account." />
      <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-lg overflow-hidden">
        <div className="bg-primary text-primary-foreground py-8 px-6 text-center">
          <img src={oxfordLogo} alt="Oxford Skills Center" className="h-16 w-auto mx-auto mb-3 object-contain" />
          <h1 className="text-2xl font-bold">Reset Password</h1>
          <p className="text-sm opacity-90 mt-1">Choose a new secure password</p>
        </div>

        <div className="p-6">
          {hasSession === false ? (
            <div className="text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                This reset link is invalid or has expired. Please request a new one.
              </p>
              <Link to="/forgot-password" className="text-primary hover:underline text-sm font-medium">
                Request a new reset link →
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="new-password">New Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="new-password" type={show ? 'text' : 'password'} minLength={6} value={password} onChange={e => setPassword(e.target.value)} required className="pl-9 pr-9" />
                  <button type="button" onClick={() => setShow(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm-password">Confirm New Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input id="confirm-password" type={show ? 'text' : 'password'} minLength={6} value={confirm} onChange={e => setConfirm(e.target.value)} required className="pl-9" />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? 'Updating…' : 'Update Password'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
