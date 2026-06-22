import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

type Status = 'processing' | 'success' | 'error';

/**
 * Handles Supabase auth redirects (email confirmation, magic link, OAuth).
 *
 * Because the app uses HashRouter, Supabase appends its tokens / error
 * params AFTER the route hash, e.g.
 *   https://site/#/auth/callback#access_token=...&refresh_token=...
 *   https://site/#/auth/callback?code=...
 *   https://site/#/auth/callback#error=access_denied&error_code=otp_expired
 *
 * We parse whichever form arrived, set the session, and route the user on.
 */
const AuthCallbackPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [status, setStatus] = useState<Status>('processing');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);

  useEffect(() => {
    const run = async () => {
      // New links arrive at /#/auth/callback, while older email links may still
      // arrive directly at /#access_token=...; support both shapes.
      const raw = window.location.href;
      const afterCallback = raw.split('/auth/callback')[1];
      const hashPayload = window.location.hash;
      const payloadSource = afterCallback || hashPayload;
      const payload = payloadSource
        .replace(/^#\/?/, '')
        .replace(/^\/?auth\/callback/, '')
        .replace(/^[#?&]/, '');
      const params = new URLSearchParams(payload);

      const errorCode = params.get('error_code') || params.get('error');
      const errorDesc = params.get('error_description');
      const accessToken = params.get('access_token');
      const refreshToken = params.get('refresh_token');
      const code = params.get('code');
      const type = params.get('type'); // signup | recovery | magiclink | invite

      if (errorCode) {
        setStatus('error');
        setErrorMessage(
          decodeURIComponent(errorDesc?.replace(/\+/g, ' ') || errorCode)
        );
        return;
      }

      try {
        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error) throw error;
        } else if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else {
          // No tokens, no code, no error — nothing to do.
          // Fall through: if a session already exists we'll route to dashboard.
        }

        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          setStatus('error');
          setErrorMessage('No active session was created. Please sign in.');
          return;
        }

        setStatus('success');
        toast({
          title: type === 'recovery' ? 'Verified — set a new password' : 'Email confirmed',
          description: 'You are now signed in.',
        });

        // Recovery links must land on the reset form, not the dashboard.
        let dest = '/dashboard';
        if (type === 'recovery') {
          dest = '/reset-password';
        } else {
          // Drain any pending agent application that was stashed during sign-up.
          try {
            const stashRaw = localStorage.getItem('pending_agent_application');
            if (stashRaw) {
              const stash = JSON.parse(stashRaw);
              stash.user_id = data.session.user.id;
              if (!stash.email) stash.email = data.session.user.email;
              const { error: insErr } = await supabase
                .from('agent_applications')
                .insert(stash as any);
              if (!insErr) {
                localStorage.removeItem('pending_agent_application');
                dest = '/agents/portal';
              }
            }
          } catch { /* ignore — fall through to role-based routing */ }

          if (dest === '/dashboard') {
            const { resolvePostLoginPath } = await import('@/utils/agentRouting');
            dest = await resolvePostLoginPath({
              userId: data.session.user.id,
              email: data.session.user.email,
              metadata: data.session.user.user_metadata,
            });
          }
        }
        // Brief delay so the success state is visible.
        setTimeout(() => navigate(dest, { replace: true }), 600);
      } catch (err: any) {
        setStatus('error');
        setErrorMessage(err?.message || 'Could not complete sign-in.');
      }
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setResending(true);
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: resendEmail.trim(),
      options: { emailRedirectTo: `${window.location.origin}/#/auth/callback` },
    });
    setResending(false);
    if (error) {
      toast({ title: 'Could not resend', description: error.message, variant: 'destructive' });
    } else {
      toast({
        title: 'Confirmation email sent',
        description: 'Check your inbox for a fresh link.',
      });
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-sm p-8">
        {status === 'processing' && (
          <div className="text-center space-y-3">
            <Loader2 className="w-10 h-10 mx-auto animate-spin text-primary" />
            <h1 className="text-xl font-semibold">Signing you in…</h1>
            <p className="text-sm text-muted-foreground">
              Verifying your email and creating your session.
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 mx-auto text-green-600" />
            <h1 className="text-xl font-semibold">Email confirmed</h1>
            <p className="text-sm text-muted-foreground">Redirecting you now…</p>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-5">
            <div className="text-center space-y-2">
              <AlertCircle className="w-10 h-10 mx-auto text-destructive" />
              <h1 className="text-xl font-semibold">Link not valid</h1>
              <p className="text-sm text-muted-foreground">
                {errorMessage ||
                  'Your confirmation link has expired or was already used.'}
              </p>
            </div>

            <form onSubmit={handleResend} className="space-y-3 border-t border-border pt-5">
              <div className="space-y-1.5">
                <Label htmlFor="resend-email">Resend confirmation email</Label>
                <Input
                  id="resend-email"
                  type="email"
                  placeholder="you@example.com"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={resending}>
                {resending ? 'Sending…' : 'Send new link'}
              </Button>
            </form>

            <div className="text-center text-sm">
              <Link to="/auth" className="text-primary hover:underline">
                Back to Sign In
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuthCallbackPage;
