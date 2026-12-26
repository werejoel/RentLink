import { apiError } from "./api-route";

export async function getActiveSubscriptionExpiry(userId: string): Promise<string | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("subscriptions")
    .select("active_until")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data?.active_until && Date.parse(data.active_until) > Date.now()
    ? data.active_until
    : null;
}

export async function canViewFullListing(input: {
  userId: string | null;
  ownerId: string | null;
  isSample: boolean;
}): Promise<{ allowed: boolean; activeUntil: string | null }> {
  if (input.isSample) return { allowed: true, activeUntil: null };
  if (!input.userId) return { allowed: false, activeUntil: null };
  if (input.userId === input.ownerId) return { allowed: true, activeUntil: null };

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: role, error: roleError } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", input.userId)
    .eq("role", "admin")
    .maybeSingle();
  if (roleError) throw roleError;
  if (role) return { allowed: true, activeUntil: null };

  const activeUntil = await getActiveSubscriptionExpiry(input.userId);
  return { allowed: activeUntil !== null, activeUntil };
}

export async function loadPrivateListingFields(id: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("properties")
    .select("description, address, amenities, latitude, longitude, contact_phone, review_note")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw apiError(404, "This home is no longer listed.");
  return data;
}
