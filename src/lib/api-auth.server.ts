export interface ApiAuthContext {
  userId: string | null;
  getDataAccessToken(): Promise<string | null>;
}

export class ApiAuthError extends Error {}

const authenticateWithSupabase = () => import("./supabase-auth-api.server");

export async function authenticateApiRequest(request: Request, allowAnonymous = false): Promise<ApiAuthContext> {
  const binding = await authenticateWithSupabase();
  const identity = await binding.authenticateApiRequest(request, allowAnonymous);
  if (!identity) throw new ApiAuthError("Sign-in required");
  return identity;
}
