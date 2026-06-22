import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { isAgentAccount } from '@/utils/agentRouting';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAdmin: boolean;
  isAgent: boolean;
  profile: any | null;
  refreshProfile: () => Promise<void>;
  signUp: (
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    extra?: Record<string, string>
  ) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any; isAdmin?: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isAgent, setIsAgent] = useState(false);
  const [profile, setProfile] = useState<any | null>(null);

  // Track the last user id we hydrated, so we don't re-run loadUserData on every
  // TOKEN_REFRESHED / INITIAL_SESSION event (which causes redirect/refetch loops).
  const lastHydratedUserId = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const hydrateFor = (newSession: Session | null) => {
      const uid = newSession?.user?.id ?? null;
      setSession(newSession);
      setUser(newSession?.user ?? null);

      if (!uid) {
        lastHydratedUserId.current = null;
        setProfile(null);
        setIsAdmin(false);
        setIsAgent(false);
        setLoading(false);
        return;
      }

      // Same user as before (e.g. silent token refresh) — don't refetch.
      if (lastHydratedUserId.current === uid) {
        setLoading(false);
        return;
      }
      lastHydratedUserId.current = uid;

      // Defer DB calls so we never block the auth callback.
      setTimeout(() => {
        if (cancelled) return;
        loadUserData(uid).finally(() => {
          if (!cancelled) setLoading(false);
        });
      }, 0);
    };

    // 1) Listener first (per Supabase guidance)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        // Only events that actually change identity should re-hydrate.
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED' || event === 'INITIAL_SESSION') {
          hydrateFor(newSession);
        } else {
          // TOKEN_REFRESHED, PASSWORD_RECOVERY, etc. — just keep session fresh.
          setSession(newSession);
          setUser(newSession?.user ?? null);
        }
      }
    );

    // 2) Initial session check (safety net if INITIAL_SESSION doesn't fire)
    supabase.auth.getSession().then(({ data: { session: existingSession } }) => {
      if (cancelled) return;
      if (lastHydratedUserId.current === (existingSession?.user?.id ?? null)) {
        setLoading(false);
        return;
      }
      hydrateFor(existingSession);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);


  const PROFILE_META_FIELDS = [
    'first_name', 'last_name', 'phone', 'passport_number', 'date_of_birth',
    'nationality', 'father_name', 'mother_name', 'gender', 'marital_status',
    'children', 'last_qualification', 'postal_code', 'country', 'blood_group',
    'religion', 'address',
  ] as const;

  const syncProfileFromMetadata = async (
    userId: string,
    email: string | undefined,
    metadata: Record<string, any> | undefined,
    existingProfile: any | null,
  ) => {
    if (!metadata) return existingProfile;
    const updates: Record<string, any> = {};
    for (const key of PROFILE_META_FIELDS) {
      const metaVal = metadata[key];
      if (metaVal === undefined || metaVal === null || metaVal === '') continue;
      const current = existingProfile?.[key];
      if (current === undefined || current === null || current === '') {
        updates[key] = key === 'date_of_birth' ? metaVal : metaVal;
      }
    }
    if (Object.keys(updates).length === 0) return existingProfile;

    if (existingProfile) {
      const { data } = await (supabase
        .from('profiles')
        .update(updates)
        .eq('user_id', userId)
        .select()
        .maybeSingle() as any);
      return data ?? existingProfile;
    } else {
      const { data } = await (supabase
        .from('profiles')
        .insert([{ user_id: userId, email: email ?? '', ...updates }])
        .select()
        .maybeSingle() as any);
      return data ?? null;
    }
  };

  const ADMIN_EMAILS = ['oxfordskillscenterltd@gmail.com'];

  const loadUserData = async (userId: string) => {
    const [{ data: profileData }, { data: roleData }] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', userId),
    ]);
    const { data: userResp } = await supabase.auth.getUser();
    const meta = userResp?.user?.user_metadata as Record<string, any> | undefined;
    const email = userResp?.user?.email;
    const synced = await syncProfileFromMetadata(userId, email, meta, profileData);
    setProfile(synced ?? profileData ?? null);
    const roles = (roleData ?? []).map((r: any) => r.role);
    const normalizedEmail = (email ?? '').trim().toLowerCase();
    const isAdminByEmail = !!normalizedEmail && ADMIN_EMAILS.includes(normalizedEmail);
    const admin = roles.includes('admin') || isAdminByEmail;
    const agent = !admin && await isAgentAccount({
      userId,
      email,
      metadata: meta,
    });
    // eslint-disable-next-line no-console
    console.log('[auth] loadUserData', { email, normalizedEmail, roles, isAdminByEmail, admin, agent });

    // Self-heal: if recognized as admin by email but no DB row, insert it
    if (isAdminByEmail && !roles.includes('admin')) {
      try {
        await (supabase.from('user_roles') as any).insert({ user_id: userId, role: 'admin' });
      } catch { /* ignore — RLS or duplicate */ }
    }

    setIsAdmin(admin);
    setIsAgent(agent);
    return { isAdmin: admin };
  };

  const signUp = async (
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    extra: Record<string, string> = {}
  ) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/#/auth/callback`,
        data: { first_name: firstName, last_name: lastName, ...extra },
      },
    });
    return { error };
  };

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setLoading(false);
      return { error };
    }
    if (data.user) lastHydratedUserId.current = data.user.id;
    const roleState = data.user ? await loadUserData(data.user.id) : { isAdmin: false };

    setLoading(false);
    return { error, isAdmin: roleState.isAdmin };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const refreshProfile = async () => {
    if (user?.id) await loadUserData(user.id);
  };

  return (
    <AuthContext.Provider
      value={{ user, session, loading, isAdmin, isAgent, profile, refreshProfile, signUp, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
