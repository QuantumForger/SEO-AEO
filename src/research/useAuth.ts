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
      let error: { message: string; status?: number } | null = null;
      try {
        ({ error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password }));
      } catch (e) {
        throw new Error(`Couldn't reach Supabase (${(e as Error).message}). Check your internet connection and try again.`);
      }
      if (!error) return;
      if (/invalid login credentials/i.test(error.message)) {
        throw new Error('Email or password is wrong. Use the password you set for this email in Supabase (Authentication → Users). You can set a new one there with "Reset password" or by editing the user.');
      }
      if (!error.status) throw new Error(`Couldn't reach Supabase: ${error.message}. Check your internet connection and try again.`);
      throw new Error(error.message);
    },
    signOut: () => supabase?.auth.signOut(),
  };
}
