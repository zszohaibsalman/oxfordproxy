import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import SEOHead from '@/components/shared/SEOHead';
import { Mail, Phone, Sparkles, KeyRound, ArrowLeft } from 'lucide-react';
import oxfordLogo from '@/assets/oxford-logo.png';

const ForgotPasswordPage = () => {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [magicEmail, setMagicEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const redirectUrl = `${window.location.origin}/#/reset-password`;

  const sendResetEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('email');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: redirectUrl,
    });
    setBusy(null);
    if (error) toast({ title: 'Could not send email', description: error.message, variant: 'destructive' });
    else toast({ title: 'Reset link sent', description: 'Check your inbox for the password reset link.' });
  };

  const sendMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('magic');
    const { error } = await supabase.auth.signInWithOtp({
      email: magicEmail.trim(),
      options: { emailRedirectTo: `${window.location.origin}/#/auth/callback` },
    });
    setBusy(null);
    if (error) toast({ title: 'Could not send magic link', description: error.message, variant: 'destructive' });
    else toast({ title: 'Magic link sent', description: 'Click the link in your email to sign in.' });
  };

  const sendSmsOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('sms');
    const { error } = await supabase.auth.signInWithOtp({ phone: phone.trim() });
    setBusy(null);
    if (error) toast({ title: 'Could not send code', description: error.message, variant: 'destructive' });
    else { setOtpSent(true); toast({ title: 'Code sent', description: 'Enter the 6-digit code from the SMS.' }); }
  };

  const verifySmsOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('verify');
    const { error } = await supabase.auth.verifyOtp({ phone: phone.trim(), token: otp.trim(), type: 'sms' });
    setBusy(null);
    if (error) toast({ title: 'Invalid code', description: error.message, variant: 'destructive' });
    else toast({ title: 'Signed in', description: 'You can now reset your password from your dashboard.' });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-muted/40 to-background py-10 px-4">
      <SEOHead
        title="Account Recovery | Oxford Skills Center"
        description="Recover your Oxford Skills Center account by email reset link, magic link, or phone verification code."
      />
      <div className="w-full max-w-xl bg-card border border-border rounded-2xl shadow-lg overflow-hidden">
        <div className="bg-primary text-primary-foreground py-8 px-6 text-center">
          <img src={oxfordLogo} alt="Oxford Skills Center" className="h-16 w-auto mx-auto mb-3 object-contain" />
          <h1 className="text-2xl font-bold">Account Recovery</h1>
          <p className="text-sm opacity-90 mt-1">Choose how you'd like to recover access</p>
        </div>

        <div className="p-6">
          <Tabs defaultValue="email" className="w-full">
            <TabsList className="grid grid-cols-3 mb-6">
              <TabsTrigger value="email"><Mail className="w-4 h-4 mr-1" />Email</TabsTrigger>
              <TabsTrigger value="magic"><Sparkles className="w-4 h-4 mr-1" />Magic Link</TabsTrigger>
              <TabsTrigger value="phone"><Phone className="w-4 h-4 mr-1" />Phone</TabsTrigger>
            </TabsList>

            <TabsContent value="email">
              <form onSubmit={sendResetEmail} className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  We'll email you a secure link to reset your password.
                </p>
                <div className="space-y-1.5">
                  <Label htmlFor="reset-email">Account Email</Label>
                  <Input id="reset-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
                </div>
                <Button type="submit" className="w-full" disabled={busy === 'email'}>
                  {busy === 'email' ? 'Sending…' : 'Send Reset Link'}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="magic">
              <form onSubmit={sendMagicLink} className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Get a one-click sign-in link sent to your email — no password needed.
                </p>
                <div className="space-y-1.5">
                  <Label htmlFor="magic-email">Account Email</Label>
                  <Input id="magic-email" type="email" required value={magicEmail} onChange={e => setMagicEmail(e.target.value)} placeholder="you@example.com" />
                </div>
                <Button type="submit" className="w-full" disabled={busy === 'magic'}>
                  {busy === 'magic' ? 'Sending…' : 'Send Magic Link'}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="phone">
              {!otpSent ? (
                <form onSubmit={sendSmsOtp} className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    We'll text you a 6-digit verification code.
                  </p>
                  <div className="space-y-1.5">
                    <Label htmlFor="phone">Mobile Number (with country code)</Label>
                    <Input id="phone" type="tel" required value={phone} onChange={e => setPhone(e.target.value)} placeholder="+44 7700 900000" />
                  </div>
                  <Button type="submit" className="w-full" disabled={busy === 'sms'}>
                    {busy === 'sms' ? 'Sending…' : 'Send SMS Code'}
                  </Button>
                </form>
              ) : (
                <form onSubmit={verifySmsOtp} className="space-y-4">
                  <p className="text-sm text-muted-foreground">Enter the 6-digit code sent to {phone}.</p>
                  <div className="space-y-1.5">
                    <Label htmlFor="otp">Verification Code</Label>
                    <Input id="otp" inputMode="numeric" maxLength={6} required value={otp} onChange={e => setOtp(e.target.value)} placeholder="123456" />
                  </div>
                  <Button type="submit" className="w-full" disabled={busy === 'verify'}>
                    {busy === 'verify' ? 'Verifying…' : 'Verify & Sign In'}
                  </Button>
                  <button type="button" onClick={() => setOtpSent(false)} className="text-sm text-primary hover:underline w-full text-center">
                    Use a different number
                  </button>
                </form>
              )}
            </TabsContent>
          </Tabs>

          <div className="mt-6 pt-4 border-t border-border text-center text-sm">
            <Link to="/auth" className="inline-flex items-center text-primary hover:underline">
              <ArrowLeft className="w-4 h-4 mr-1" /> Back to Sign In
            </Link>
            <p className="text-xs text-muted-foreground mt-2">
              Still need help?{' '}
              <Link to="/support?topic=account-recovery" className="text-primary hover:underline">Contact Support</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
