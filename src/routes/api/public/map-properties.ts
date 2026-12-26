import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { MapProperty, PUBLIC_SEARCH_STATUS, SUMMARY_COLUMNS, toSummary } from "@/lib/api-schemas/rentlink";

const PAGE = 100;
const MAP_COLUMNS = `${SUMMARY_COLUMNS}, address, latitude, longitude`;

export const Route = createFileRoute("/api/public/map-properties")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMapProperties",
        public: true,
        input: z.object({ offset: z.number().int().min(0).max(100000).optional() }),
        output: z.object({
          properties: z.array(MapProperty),
          nextOffset: z.number().int().nullable(),
        }),
        handler: async ({ input, supabase, userId }) => {
          const offset = input.offset ?? 0;
          const { data, error } = await supabase
            .from("properties")
            .select(MAP_COLUMNS)
            .eq("status", PUBLIC_SEARCH_STATUS)
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .range(offset, offset + PAGE);
          if (error) throw error;

          const page = data.slice(0, PAGE);
          const saved = new Set<string>();
          if (userId && page.length > 0) {
            const favourites = await supabase
              .from("favourites")
              .select("property_id")
              .eq("user_id", userId)
              .in("property_id", page.map((row) => row.id));
            if (favourites.error) throw favourites.error;
            for (const row of favourites.data) saved.add(row.property_id);
          }

          return {
            properties: page.map((row) => ({
              ...toSummary(row, saved.has(row.id)),
              address: row.address,
              latitude: row.latitude,
              longitude: row.longitude,
            })),
            nextOffset: data.length > PAGE ? offset + PAGE : null,
          };
        },
      }),
    ),
  },
});
