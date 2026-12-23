import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { OwnListing, toSummary } from "@/lib/api-schemas/rentlink";

export const Route = createFileRoute("/api/public/my-listings")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyListings",
        output: z.object({ properties: z.array(OwnListing) }),
        handler: async ({ supabase, userId }) => {
          const { data, error } = await supabase
            .from("properties")
            .select(
              "id, owner_id, title, property_type, price_ugx, bedrooms, bathrooms, area, district, image_urls, status, is_verified, is_sample, created_at, review_note",
            )
            .eq("owner_id", userId)
            .order("created_at", { ascending: false })
            .limit(200);
          if (error) throw error;
          return { properties: data.map((row) => ({ ...toSummary(row, false), reviewNote: row.review_note })) };
        },
      }),
    ),
  },
});
