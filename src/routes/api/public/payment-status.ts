import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { checkMobileMoneyPayment } from "@/lib/mobile-money.server";

export const Route = createFileRoute("/api/public/payment-status")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMobileMoneyPaymentStatus",
        input: z.object({ id: z.uuid() }),
        output: z.object({
          status: z.enum(["pending", "successful", "failed"]),
          activeUntil: z.iso.datetime({ offset: true }).nullable(),
        }),
        handler: async ({ input, userId }) => {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: payment, error } = await supabaseAdmin
            .from("mobile_money_payments")
            .select("id, provider, status")
            .eq("id", input.id)
            .eq("user_id", userId)
            .maybeSingle();
          if (error) throw error;
          if (!payment) throw apiError(404, "Payment not found.");
          if (payment.status !== "pending") {
            const { data: subscription, error: subscriptionError } = await supabaseAdmin
              .from("subscriptions")
              .select("active_until")
              .eq("user_id", userId)
              .maybeSingle();
            if (subscriptionError) throw subscriptionError;
            return { status: payment.status, activeUntil: subscription?.active_until ?? null };
          }

          const result = await checkMobileMoneyPayment({
            provider: payment.provider,
            reference: payment.id,
          });
          if (result.state === "pending") return { status: "pending" as const, activeUntil: null };
          const { data: activeUntil, error: finishError } = await supabaseAdmin.rpc(
            "finish_mobile_money_payment",
            {
              p_payment_id: payment.id,
              p_provider_status: result.providerStatus,
              p_succeeded: result.state === "successful",
            },
          );
          if (finishError) throw finishError;
          if (result.state === "successful" && !activeUntil) {
            throw apiError(409, "Payment could not be applied. Contact RentLink support.");
          }
          return { status: result.state, activeUntil };
        },
      }),
    ),
  },
});
