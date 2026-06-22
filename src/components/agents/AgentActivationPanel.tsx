import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { KeyRound, Loader2, ShieldCheck, Lock, ChevronDown, ChevronUp, Mail } from 'lucide-react';
import PhaseNoteBox from './PhaseNoteBox';

/**
 * Phase 5 — Portal Activation
 *
 * Admin: calls public.activate_agent_portal(application_id) which simply
 *   sets agent_applications.onboarding_status = 'active' and portal_status = 'active'.
 * The frontend then triggers supabase.auth.resetPasswordForEmail() so Supabase's
 * native SMTP infrastructure sends a secure setup/recovery link to the agent.
 * No custom passwords, Edge Functions, or mail queues are involved.
 *
 * Agent: read-only "waiting" / "active" badge.
 */

interface Props {
  app: any;
  mode: 'admin' | 'agent';
  onChange?: () => void;
}

const ACTIVATION_SQL = `-- ===== PHASE 5 & 6 — ONE-TIME SETUP =====
-- Run once in your external Supabase SQL editor. Safe to re-run (idempotent).

-- 1) Ensure pgcrypto is available
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2) Phase 6 columns on agent_students (triple-lock + tuition)
ALTER TABLE public.agent_students
  ADD COLUMN IF NOT EXISTS fee_paid boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS arrived_at_institute boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS biometrics_completed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tuition_paid numeric NOT NULL DEFAULT 0;

-- 3) Phase 5 RPC — activates portal (password delivery handled by Supabase Auth natively)
CREATE OR REPLACE FUNCTION public.activate_agent_portal(application_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  app_row RECORD;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins may activate agent portals';
  END IF;

  SELECT * INTO app_row FROM public.agent_applications WHERE id = application_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Agent application % not found', application_id;
  END IF;
  IF app_row.user_id IS NULL THEN
    RAISE EXCEPTION 'This agent has no linked auth user. They must create their account first.';
  END IF;

  UPDATE public.agent_applications
    SET onboarding_status = 'active',
        portal_status = 'active',
        status = 'approved',
        updated_at = now()
    WHERE id = application_id;

  RETURN jsonb_build_object('email', app_row.email, 'user_id', app_row.user_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.activate_agent_portal(uuid) TO authenticated;`;

const AgentActivationPanel = ({ app, mode, onChange }: Props) => {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [showSql, setShowSql] = useState(false);

  const certIssued = !!app?.certificate_url && !String(app.certificate_url).startsWith('pending://');
  const active = app?.onboarding_status === 'active';

  const copy = (v: string, label: string) => {
    navigator.clipboard.writeText(v);
    toast({ title: `${label} copied` });
  };

  const sendSetupLink = async () => {
    const redirectTo = `${window.location.origin}/agent-login`;
    const { error } = await supabase.auth.resetPasswordForEmail(app.email, {
      redirectTo,
    });
    if (error) throw error;
  };

  const activate = async () => {
    setBusy(true);

    // 1) Activate the agent record in the database
    const { data, error } = await supabase.rpc('activate_agent_portal', { application_id: app.id });
    if (error) {
      setBusy(false);
      toast({
        title: 'Activation failed',
        description: `${error.message}. Make sure the Phase 5/6 setup SQL has been run in your Supabase SQL editor.`,
        variant: 'destructive',
      });
      setShowSql(true);
      return;
    }

    // 2) Send the native Supabase secure setup link
    try {
      await sendSetupLink();
      toast({
        title: active ? 'Setup link sent' : 'Portal activated',
        description: `A secure setup link has been emailed to ${data?.email || app.email}.`,
      });
    } catch (e: any) {
      toast({
        title: active ? 'Setup link failed' : 'Portal activated — email failed',
        description: `Agent record updated, but the secure link could not be sent (${e?.message || 'unknown error'}).`,
        variant: 'destructive',
      });
    }

    setBusy(false);
    onChange?.();
  };

  // ---------- AGENT VIEW ----------
  if (mode === 'agent') {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2"><Lock size={14} /> Portal Activation Pending</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">
            Your Partnership Certificate has been issued. The OSCT admissions office will activate your
            portal shortly and email you a secure setup link. Once you click the link, you will be able
            to set your own password and sign in.
          </p>
          <PhaseNoteBox agentApplicationId={app.id} phaseIdentifier="activation" mode={mode} phaseLabel="Portal Activation" />
        </CardContent>
      </Card>
    );
  }

  // ---------- ADMIN VIEW ----------
  return (
    <Card className="border-amber-300/60">
      <CardHeader className="pb-3 border-b border-border">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <KeyRound size={14} className="text-amber-600" />
            Portal Activation — Phase 5
          </CardTitle>
          {active ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold uppercase">
              <ShieldCheck size={10} /> Active
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold uppercase">
              Pending
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-4 space-y-3">
        {!certIssued && (
          <div className="rounded-lg border border-dashed border-border bg-muted/30 p-3 text-xs text-muted-foreground flex items-center gap-2">
            <Lock size={12} /> Issue the Partnership Certificate (Phase 4) before activating the portal.
          </div>
        )}

        <div className="rounded-lg border border-border bg-card p-3 text-xs space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Username (login email)</p>
          <p className="font-mono font-bold text-foreground break-all">{app.email}</p>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
          {!active ? (
            <Button size="sm" disabled={busy || !certIssued} onClick={activate} className="bg-amber-600 hover:bg-amber-700 text-white">
              {busy ? <Loader2 size={12} className="mr-1 animate-spin" /> : <KeyRound size={12} className="mr-1" />}
              Activate Portal & Send Setup Link
            </Button>
          ) : (
            <Button size="sm" disabled={busy} variant="outline" onClick={activate}>
              {busy ? <Loader2 size={12} className="mr-1 animate-spin" /> : <Mail size={12} className="mr-1" />}
              Send Portal Setup Link
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => setShowSql(s => !s)}>
            {showSql ? <ChevronUp size={12} className="mr-1" /> : <ChevronDown size={12} className="mr-1" />}
            One-time setup SQL
          </Button>
        </div>

        {showSql && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 p-3 space-y-2">
            <p className="text-[11px] text-amber-800 dark:text-amber-300 font-semibold">
              Run this <strong>once</strong> in your external Supabase SQL editor — creates the activation RPC and the Phase-6 triple-lock columns.
            </p>
            <pre className="text-[10px] font-mono bg-card border border-border rounded p-2 overflow-x-auto max-h-64 text-foreground whitespace-pre">{ACTIVATION_SQL}</pre>
            <Button size="sm" variant="outline" onClick={() => copy(ACTIVATION_SQL, 'SQL')}>
              Copy SQL
            </Button>
          </div>
        )}
        <PhaseNoteBox agentApplicationId={app.id} phaseIdentifier="activation" mode={mode} phaseLabel="Portal Activation" />
      </CardContent>
    </Card>
  );
};

export default AgentActivationPanel;
