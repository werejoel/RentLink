import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";

import { type Enquiry, isoTime } from "./api-schemas/rentlink";

// Enquiries a tenant sent, or the ones received on an owner's listings; row-level security limits both to the caller.
export async function loadEnquiries(
  supabase: SupabaseClient<Database>,
  who: { tenantId: string } | { ownerId: string },
): Promise<z.input<typeof Enquiry>[]> {
  let query = supabase
    .from("enquiries")
    .select("id, property_id, contact_name, contact_phone, message, preferred_viewing_at, status, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if ("tenantId" in who) {
    query = query.eq("tenant_id", who.tenantId);
  } else {
    const owned = await supabase.from("properties").select("id").eq("owner_id", who.ownerId).limit(500);
    if (owned.error) throw owned.error;
    if (owned.data.length === 0) return [];
    query = query.in("property_id", owned.data.map((row) => row.id));
  }
  const { data, error } = await query;
  if (error) throw error;
  if (data.length === 0) return [];
  const properties = await supabase
    .from("properties")
    .select("id, title, area, image_urls")
    .in("id", [...new Set(data.map((row) => row.property_id))]);
  if (properties.error) throw properties.error;
  const byId = new Map(properties.data.map((row) => [row.id, row]));
  return data.map((row) => {
    const property = byId.get(row.property_id);
    return {
      id: row.id,
      propertyId: row.property_id,
      propertyTitle: property?.title ?? "Listing removed",
      propertyArea: property?.area ?? "",
      imageUrl: property?.image_urls[0] ?? null,
      contactName: row.contact_name,
      contactPhone: row.contact_phone,
      message: row.message,
      preferredViewingAt: row.preferred_viewing_at ? isoTime(row.preferred_viewing_at) : null,
      status: row.status,
      createdAt: isoTime(row.created_at),
    };
  });
}
