import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/subscription")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMySubscription",
        output: z.object({
          active: z.boolean(),
          activeUntil: z.iso.datetime({ offset: true }).nullable(),
          priceUgx: z.literal(12000),
          days: z.literal(7),
        }),
        handler: async ({ userId }) => {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data, error } = await supabaseAdmin
            .from("subscriptions")
            .select("active_until")
            .eq("user_id", userId)
            .maybeSingle();
          if (error) throw error;
          const activeUntil = data?.active_until ?? null;
          return {
            active: activeUntil !== null && Date.parse(activeUntil) > Date.now(),
            activeUntil,
            priceUgx: 12000 as const,
            days: 7 as const,
          };
        },
      }),
    ),
  },
});
