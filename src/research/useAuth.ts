import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, useLocalTestStore } from './supabaseClient';

/** Supabase Auth session. In local test mode there is no sign-in. */
export function useAuth() {
  const needsAuth = !useLocalTestStore && supabase != null;
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!needsAuth);

  useEffect(() => {
    if (!needsAuth) return;
    supabase!.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data: sub } = supabase!.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, [needsAuth]);

  return {
    needsAuth,
    ready,
    signedIn: !needsAuth || session != null,
    email: session?.user.email ?? null,
    signIn: async (email: string, password: string) => {
      const { error } = await supabase!.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
    },
    signOut: () => supabase?.auth.signOut(),
  };
}
