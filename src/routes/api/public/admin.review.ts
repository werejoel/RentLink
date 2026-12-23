import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { PropertySummary, SUMMARY_COLUMNS, toSummary } from "@/lib/api-schemas/rentlink";

export const Route = createFileRoute("/api/public/admin/review")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listReviewQueue",
        output: z.object({ properties: z.array(PropertySummary), openReports: z.number().int() }),
        handler: async ({ supabase, userId }) => {
          const admin = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
          if (admin.error) throw admin.error;
          if (!admin.data) throw apiError(403, "Only RentLink reviewers can open the review queue");
          const [queue, reports] = await Promise.all([
            supabase.from("properties").select(SUMMARY_COLUMNS).eq("status", "under_review").order("created_at", { ascending: true }).limit(200),
            supabase.from("listing_reports").select("id", { count: "exact", head: true }).eq("status", "open"),
          ]);
          if (queue.error) throw queue.error;
          if (reports.error) throw reports.error;
          return { properties: queue.data.map((row) => toSummary(row, false)), openReports: reports.count ?? 0 };
        },
      }),
    ),
  },
});
