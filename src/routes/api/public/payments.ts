import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { ApiRouteError, apiHandlers, apiPost } from "@/lib/api-route";
import {
  assertMobileMoneyConfigured,
  normalizeUgandanMobile,
  requestMobileMoneyPayment,
} from "@/lib/mobile-money.server";

const Provider = z.enum(["mtn_momo", "airtel_money"]);

export const Route = createFileRoute("/api/public/payments")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createMobileMoneyPayment",
        input: z.object({ provider: Provider, phone: z.string().trim().min(7).max(24) }),
        output: z.object({
          id: z.uuid(),
          status: z.literal("pending"),
          amountUgx: z.literal(12000),
          days: z.literal(7),
          message: z.string(),
        }),
        handler: async ({ input, userId }) => {
          assertMobileMoneyConfigured(input.provider);
          const phone = normalizeUgandanMobile(input.phone);
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: payment, error } = await supabaseAdmin
            .from("mobile_money_payments")
            .insert({ user_id: userId, provider: input.provider, phone })
            .select("id")
            .single();
          if (error) throw error;

          let message = "Approve the mobile-money prompt to activate 7 days of access.";
          try {
            await requestMobileMoneyPayment({
              provider: input.provider,
              phone,
              reference: payment.id,
            });
          } catch (error) {
            if (error instanceof ApiRouteError) {
              message =
                "Payment status is not confirmed yet. Check this payment before starting another.";
            } else {
              throw error;
            }
          }
          return {
            id: payment.id,
            status: "pending" as const,
            amountUgx: 12000 as const,
            days: 7 as const,
            message,
          };
        },
      }),
    ),
  },
});
