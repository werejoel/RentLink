import type { Session } from "@supabase/supabase-js";

import { useEffect, useState } from "react";

import { supabase } from "../integrations/supabase/client";

export async function getAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export function useSession(): { session: Session | null; loading: boolean } {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    let authStateChanged = false;
    const subscription = supabase.auth.onAuthStateChange((_event, next) => {
      authStateChanged = true;
      if (!active) return;
      setSession(next);
      setLoading(false);
    });

    void supabase.auth
      .getSession()
      .then(({ data: result, error }) => {
        if (!active || authStateChanged) return;
        if (error) {
          console.error("[Auth] Could not restore the session.", error);
          setSession(null);
        } else {
          setSession(result.session);
        }
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (!active || authStateChanged) return;
        console.error("[Auth] Could not restore the session.", error);
        setSession(null);
        setLoading(false);
      });

    return () => {
      active = false;
      subscription.data.subscription.unsubscribe();
    };
  }, []);
  return { session, loading };
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signUp(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
