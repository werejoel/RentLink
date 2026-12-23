import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { EnquiryStatus } from "@/lib/api-schemas/rentlink";

export const Route = createFileRoute("/api/public/enquiries/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateEnquiryStatus",
        input: z.object({ id: z.uuid(), status: EnquiryStatus }),
        output: z.object({ id: z.uuid(), status: EnquiryStatus }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("enquiries")
            .update({ status: input.status })
            .eq("id", input.id)
            .select("id, status")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Enquiry not found");
          return data;
        },
      }),
    ),
  },
});
