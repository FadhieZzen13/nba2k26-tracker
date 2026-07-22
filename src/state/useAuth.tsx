import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, SUPABASE_CONFIGURED } from '../lib/supabase';

export interface AuthApi {
  session: Session | null;
  user: User | null;
  loading: boolean;
  configured: boolean;
  signInWithEmail: (email: string) => Promise<{ error: string | null }>;
  verifyOtp: (email: string, code: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthApi | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!SUPABASE_CONFIGURED) {
      setLoading(false);
      return;
    }
    // Initial load — Supabase persists its own session token in localStorage.
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch((err) => console.error('[auth] getSession failed', err))
      .finally(() => setLoading(false));

    // Keep session current across reloads / token refresh / sign-in-out.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const api = useMemo<AuthApi>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      configured: SUPABASE_CONFIGURED,
      async signInWithEmail(email) {
        if (!SUPABASE_CONFIGURED) return { error: 'Cloud sync is not configured.' };
        const { error } = await supabase.auth.signInWithOtp({ email });
        return { error: error ? error.message : null };
      },
      async verifyOtp(email, code) {
        if (!SUPABASE_CONFIGURED) return { error: 'Cloud sync is not configured.' };
        const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
        return { error: error ? error.message : null };
      },
      async signOut() {
        if (!SUPABASE_CONFIGURED) return;
        await supabase.auth.signOut();
      },
    }),
    [session, loading]
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used within AuthProvider');
  return v;
}
