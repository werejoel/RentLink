import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { Enquiry } from "@/lib/api-schemas/rentlink";
import { loadEnquiries } from "@/lib/enquiries.server";

export const Route = createFileRoute("/api/public/enquiries")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyEnquiries",
        output: z.object({ enquiries: z.array(Enquiry) }),
        handler: async ({ supabase, userId }) => ({ enquiries: await loadEnquiries(supabase, { tenantId: userId }) }),
      }),
      apiPost({
        name: "createEnquiry",
        input: z.object({
          propertyId: z.uuid(),
          message: z.string().trim().min(1).max(1000),
          preferredViewingAt: z.iso.datetime({ offset: true }).nullable(),
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const property = await supabase.from("properties").select("id, status").eq("id", input.propertyId).maybeSingle();
          if (property.error) throw property.error;
          if (!property.data) throw apiError(404, "This home is no longer listed");
          if (property.data.status !== "available") throw apiError(409, "This home is no longer available");
          // The same message sent again within two minutes is a retry, not a second enquiry.
          const since = new Date(Date.now() - 2 * 60 * 1000).toISOString();
          const repeat = await supabase
            .from("enquiries")
            .select("id")
            .eq("tenant_id", userId)
            .eq("property_id", input.propertyId)
            .eq("message", input.message)
            .gte("created_at", since)
            .limit(1);
          if (repeat.error) throw repeat.error;
          const existing = repeat.data[0];
          if (existing) return { id: existing.id };
          const profile = await supabase.from("profiles").select("full_name, phone").eq("id", userId).maybeSingle();
          if (profile.error) throw profile.error;
          const { data, error } = await supabase
            .from("enquiries")
            .insert({
              property_id: input.propertyId,
              tenant_id: userId,
              contact_name: profile.data?.full_name ?? "",
              contact_phone: profile.data?.phone ?? null,
              message: input.message,
              preferred_viewing_at: input.preferredViewingAt,
            })
            .select("id")
            .single();
          if (error) throw error;
          return { id: data.id };
        },
      }),
    ),
  },
});
