import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

const SESSION_KEY = 'osct_session_id';

function getSessionId(): string {
  let sid = sessionStorage.getItem(SESSION_KEY);
  if (!sid) {
    sid = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(SESSION_KEY, sid);
  }
  return sid;
}

// Tracks one row per (session, path) to avoid spamming on re-renders.
const loggedPaths = new Set<string>();

export const useVisitTracker = () => {
  const location = useLocation();

  useEffect(() => {
    const path = location.pathname + location.search;
    const session_id = getSessionId();
    const key = `${session_id}::${path}`;
    if (loggedPaths.has(key)) return;
    loggedPaths.add(key);

    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        await (supabase.from('site_visits') as any).insert({
          session_id,
          user_id: user?.id ?? null,
          path,
          referrer: document.referrer || '',
          user_agent: navigator.userAgent.slice(0, 500),
        });
      } catch {
        /* silent */
      }
    })();
  }, [location.pathname, location.search]);
};
