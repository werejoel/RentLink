import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import type { TablesUpdate } from "@/integrations/supabase/types";
import { apiDelete, apiError, apiGet, apiHandlers, apiPatch } from "@/lib/api-route";
import { PropertyDetail, PropertyFields, SUMMARY_COLUMNS, toSummary } from "@/lib/api-schemas/rentlink";
import { canViewFullListing, loadPrivateListingFields } from "@/lib/subscriptions.server";

export const Route = createFileRoute("/api/public/properties/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProperty",
        public: true,
        input: z.object({ id: z.uuid() }),
        output: PropertyDetail,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase.from("properties").select(SUMMARY_COLUMNS).eq("id", input.id).maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "This home is no longer listed");
          const isOwner = userId !== null && data.owner_id === userId;
          const access = await canViewFullListing({ userId, ownerId: data.owner_id, isSample: data.is_sample });
          const privateFields = access.allowed ? await loadPrivateListingFields(input.id) : null;
          let saved = false;
          if (userId) {
            const favourite = await supabase
              .from("favourites")
              .select("property_id")
              .eq("user_id", userId)
              .eq("property_id", input.id)
              .maybeSingle();
            if (favourite.error) throw favourite.error;
            saved = Boolean(favourite.data);
          }
          return {
            ...toSummary(data, saved),
            description: privateFields?.description ?? "",
            address: privateFields?.address ?? "",
            amenities: privateFields?.amenities ?? [],
            imageUrls: data.image_urls,
            contactPhone: access.allowed && !data.is_sample ? (privateFields?.contact_phone ?? null) : null,
            isOwner,
            isUnlocked: access.allowed,
            accessExpiresAt: access.activeUntil,
            reviewNote: isOwner ? (privateFields?.review_note ?? null) : null,
          };
        },
      }),
      apiPatch({
        name: "updateProperty",
        input: PropertyFields.partial().extend({
          id: z.uuid(),
          status: z.enum(["draft", "under_review", "available", "reserved", "occupied"]).optional(),
        }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase }) => {
          const changes: TablesUpdate<"properties"> = {};
          if (input.title !== undefined) changes.title = input.title;
          if (input.description !== undefined) changes.description = input.description;
          if (input.propertyType !== undefined) changes.property_type = input.propertyType;
          if (input.priceUgx !== undefined) changes.price_ugx = input.priceUgx;
          if (input.bedrooms !== undefined) changes.bedrooms = input.bedrooms;
          if (input.bathrooms !== undefined) changes.bathrooms = input.bathrooms;
          if (input.address !== undefined) changes.address = input.address;
          if (input.area !== undefined) changes.area = input.area;
          if (input.district !== undefined) changes.district = input.district;
          if (input.amenities !== undefined) changes.amenities = input.amenities;
          if (input.contactPhone !== undefined) changes.contact_phone = input.contactPhone;
          if (input.status !== undefined) changes.status = input.status;
          const { data, error } = await supabase.from("properties").update(changes).eq("id", input.id).select("id").maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Listing not found");
          return { id: data.id };
        },
      }),
      apiDelete({
        name: "deleteProperty",
        input: z.object({ id: z.uuid() }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.from("properties").delete().eq("id", input.id).select("id").maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Listing not found");
          return { id: data.id };
        },
      }),
    ),
  },
});
