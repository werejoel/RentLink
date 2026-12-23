import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/reports")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createReport",
        input: z.object({
          propertyId: z.uuid(),
          reason: z.enum(["suspicious", "inaccurate", "duplicate", "inappropriate", "other"]),
          details: z.string().trim().max(1000),
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("listing_reports")
            .insert({ property_id: input.propertyId, reporter_id: userId, reason: input.reason, details: input.details })
            .select("id")
            .single();
          if (error) throw error;
          return { id: data.id };
        },
      }),
    ),
  },
});
