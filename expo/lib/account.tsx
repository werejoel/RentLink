import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { supabase } from "../integrations/supabase/client";
import { getMe, type GetMeOutput } from "./api.gen";
import { clearSaved } from "./saved";
import { signOut as endSession, useSession } from "./supabase-auth";

export type SignupRole = "tenant" | "landlord" | "agent";

interface Account {
  loading: boolean;
  signedIn: boolean;
  email: string | null;
  me: GetMeOutput | null;
  canList: boolean;
  isAdmin: boolean;
  refreshMe: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AccountContext = createContext<Account | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const { session, loading } = useSession();
  const userId = session?.user.id ?? null;
  const email = session?.user.email ?? null;
  const [me, setMe] = useState<GetMeOutput | null>(null);

  const refreshMe = useCallback(async () => {
    if (!userId) {
      setMe(null);
      return;
    }
    try {
      setMe(await getMe());
    } catch {
      // The account screen offers a retry; the rest of the app works without the profile.
    }
  }, [userId]);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const value = useMemo<Account>(() => {
    const roles: string[] = me?.roles ?? [];
    return {
      loading,
      signedIn: userId !== null,
      email,
      me: userId ? me : null,
      canList: roles.includes("landlord") || roles.includes("agent") || roles.includes("admin"),
      isAdmin: roles.includes("admin"),
      refreshMe,
      signOut: async () => {
        await endSession();
        clearSaved();
      },
    };
  }, [loading, userId, email, me, refreshMe]);

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount(): Account {
  const value = useContext(AccountContext);
  if (!value) throw new Error("useAccount needs AccountProvider");
  return value;
}

/** Creates the account with the chosen role. Admin is never chosen here; a RentLink admin assigns it. */
export async function createAccount(input: {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  role: SignupRole;
}): Promise<"signed-in" | "confirm-email" | "exists"> {
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: { data: { full_name: input.fullName, phone: input.phone, role: input.role } },
  });
  if (error) {
    if (/already/i.test(error.message)) return "exists";
    throw error;
  }
  if (data.user && data.user.identities && data.user.identities.length === 0) return "exists";
  return data.session ? "signed-in" : "confirm-email";
}
