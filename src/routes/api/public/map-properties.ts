import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { MapProperty, PUBLIC_SEARCH_STATUS, SUMMARY_COLUMNS, toSummary } from "@/lib/api-schemas/rentlink";
import { canViewFullListing } from "@/lib/subscriptions.server";

const PAGE = 100;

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
            .select(SUMMARY_COLUMNS)
            .eq("status", PUBLIC_SEARCH_STATUS)
            .order("created_at", { ascending: false })
            .order("id", { ascending: true })
            .range(offset, offset + PAGE);
          if (error) throw error;

          const page = data.slice(0, PAGE);
          const access = await canViewFullListing({ userId, ownerId: null, isSample: false });
          const privateLocations = new Map<
            string,
            { address: string; latitude: number | null; longitude: number | null }
          >();
          if (access.allowed && page.length > 0) {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            const locations = await supabaseAdmin
              .from("properties")
              .select("id, address, latitude, longitude")
              .in("id", page.map((row) => row.id));
            if (locations.error) throw locations.error;
            for (const location of locations.data) {
              privateLocations.set(location.id, location);
            }
          }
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
              address: privateLocations.get(row.id)?.address ?? "",
              latitude: privateLocations.get(row.id)?.latitude ?? null,
              longitude: privateLocations.get(row.id)?.longitude ?? null,
              isLocationUnlocked: access.allowed,
            })),
            nextOffset: data.length > PAGE ? offset + PAGE : null,
          };
        },
      }),
    ),
  },
});
