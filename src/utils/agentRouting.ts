import { supabase } from '@/integrations/supabase/client';

export const AGENT_PORTAL_PATH = '/agents/portal';

export async function isAgentAccount(opts: {
  userId?: string | null;
  email?: string | null;
  metadata?: Record<string, any> | null;
}): Promise<boolean> {
  const { userId, metadata } = opts;
  const email = opts.email?.trim();

  if (metadata?.role === 'agent' || metadata?.account_type === 'agent') return true;

  if (!userId && !email) return false;

  try {
    if (userId) {
      const { data: roleRow } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('role', 'agent')
        .maybeSingle();
      if (roleRow) return true;

      const { data: appByUser } = await supabase
        .from('agent_applications')
        .select('id')
        .eq('user_id', userId)
        .limit(1)
        .maybeSingle();
      if (appByUser) return true;
    }

    if (email) {
      const { data: appByEmail } = await supabase
        .from('agent_applications')
        .select('id')
        .ilike('email', email)
        .limit(1)
        .maybeSingle();
      if (appByEmail) return true;
    }
  } catch {
    return false;
  }

  return false;
}

/**
 * Returns the correct post-auth landing route for a user.
 * Agents are strictly routed to /agents/portal (the 6-phase onboarding dashboard
 * or active agent portal). Admins go to /admin. Everyone else to /dashboard.
 */
export async function resolvePostLoginPath(opts: {
  userId?: string | null;
  email?: string | null;
  isAdmin?: boolean;
  metadata?: Record<string, any> | null;
  fallback?: string;
}): Promise<string> {
  const { userId, email, isAdmin, metadata, fallback = '/dashboard' } = opts;

  if (isAdmin) return '/admin';

  if (await isAgentAccount({ userId, email, metadata })) return AGENT_PORTAL_PATH;

  return fallback;
}
