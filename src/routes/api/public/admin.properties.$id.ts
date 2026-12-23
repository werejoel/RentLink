import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { ListingStatus } from "@/lib/api-schemas/rentlink";

const outcome = { approve: "available", reject: "rejected", suspend: "suspended", request_changes: "draft" } as const;

export const Route = createFileRoute("/api/public/admin/properties/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "moderateProperty",
        input: z.object({
          id: z.uuid(),
          decision: z.enum(["approve", "reject", "suspend", "request_changes"]),
          reason: z.string().trim().max(500),
        }),
        output: z.object({ id: z.uuid(), status: ListingStatus }),
        handler: async ({ input, supabase, userId }) => {
          const admin = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
          if (admin.error) throw admin.error;
          if (!admin.data) throw apiError(403, "Only RentLink reviewers can decide on listings");
          // The database records who decided, when and why in the audit log.
          const { data, error } = await supabase
            .from("properties")
            .update({ status: outcome[input.decision], review_note: input.reason || null })
            .eq("id", input.id)
            .select("id, status")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Listing not found");
          return data;
        },
      }),
    ),
  },
});
