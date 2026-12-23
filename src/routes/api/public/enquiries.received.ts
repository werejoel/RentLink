import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Enquiry } from "@/lib/api-schemas/rentlink";
import { loadEnquiries } from "@/lib/enquiries.server";

export const Route = createFileRoute("/api/public/enquiries/received")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listReceivedEnquiries",
        output: z.object({ enquiries: z.array(Enquiry) }),
        handler: async ({ supabase, userId }) => ({ enquiries: await loadEnquiries(supabase, { ownerId: userId }) }),
      }),
    ),
  },
});
