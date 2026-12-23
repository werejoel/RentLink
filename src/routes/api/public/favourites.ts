import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { PropertySummary, SUMMARY_COLUMNS, toSummary } from "@/lib/api-schemas/rentlink";

const Target = z.object({ propertyId: z.uuid() });
const Result = z.object({ propertyId: z.uuid(), saved: z.boolean() });

export const Route = createFileRoute("/api/public/favourites")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listFavourites",
        output: z.object({ properties: z.array(PropertySummary) }),
        handler: async ({ supabase, userId }) => {
          const favourites = await supabase
            .from("favourites")
            .select("property_id, created_at")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(200);
          if (favourites.error) throw favourites.error;
          const ids = favourites.data.map((row) => row.property_id);
          if (ids.length === 0) return { properties: [] };
          const { data, error } = await supabase.from("properties").select(SUMMARY_COLUMNS).in("id", ids);
          if (error) throw error;
          const byId = new Map(data.map((row) => [row.id, row]));
          return { properties: ids.flatMap((id) => { const row = byId.get(id); return row ? [toSummary(row, true)] : []; }) };
        },
      }),
      apiPost({
        name: "addFavourite",
        input: Target,
        output: Result,
        handler: async ({ input, supabase, userId }) => {
          // Saving twice keeps one row, so a retried request never duplicates.
          const { error } = await supabase
            .from("favourites")
            .upsert({ user_id: userId, property_id: input.propertyId }, { onConflict: "user_id,property_id", ignoreDuplicates: true });
          if (error) throw error;
          return { propertyId: input.propertyId, saved: true };
        },
      }),
      apiDelete({
        name: "removeFavourite",
        input: Target,
        output: Result,
        handler: async ({ input, supabase, userId }) => {
          const { error } = await supabase.from("favourites").delete().eq("user_id", userId).eq("property_id", input.propertyId);
          if (error) throw error;
          return { propertyId: input.propertyId, saved: false };
        },
      }),
    ),
  },
});
