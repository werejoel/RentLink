import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { Role } from "@/lib/api-schemas/rentlink";

const Me = z.object({ id: z.uuid(), fullName: z.string(), phone: z.string().nullable(), roles: z.array(Role) });

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        output: Me,
        handler: async ({ supabase, userId }) => {
          const [profile, roles] = await Promise.all([
            supabase.from("profiles").select("full_name, phone").eq("id", userId).maybeSingle(),
            supabase.from("user_roles").select("role").eq("user_id", userId),
          ]);
          if (profile.error) throw profile.error;
          if (roles.error) throw roles.error;
          return {
            id: userId,
            fullName: profile.data?.full_name ?? "",
            phone: profile.data?.phone ?? null,
            roles: roles.data.map((row) => row.role),
          };
        },
      }),
      apiPatch({
        name: "updateProfile",
        input: z.object({ fullName: z.string().trim().min(1).max(120), phone: z.string().trim().max(30).nullable() }),
        output: z.object({ fullName: z.string(), phone: z.string().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("profiles")
            .update({ full_name: input.fullName, phone: input.phone || null, updated_at: new Date().toISOString() })
            .eq("id", userId)
            .select("full_name, phone")
            .single();
          if (error) throw error;
          return { fullName: data.full_name, phone: data.phone };
        },
      }),
      apiDelete({
        name: "deleteAccount",
        output: z.object({ deleted: z.boolean() }),
        handler: async ({ supabase, userId }) => {
          // The caller's own rows go first, as the caller; then the account itself.
          for (const step of [
            supabase.from("favourites").delete().eq("user_id", userId),
            supabase.from("enquiries").delete().eq("tenant_id", userId),
            supabase.from("listing_reports").delete().eq("reporter_id", userId),
            supabase.from("properties").delete().eq("owner_id", userId),
          ]) {
            const { error } = await step;
            if (error) throw error;
          }
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
          if (error) throw error;
          return { deleted: true };
        },
      }),
    ),
  },
});
