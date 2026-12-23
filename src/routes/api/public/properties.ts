import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import {
  cleanSearchTerm,
  PropertyFields,
  PropertySummary,
  PropertyType,
  PUBLIC_SEARCH_STATUS,
  SUMMARY_COLUMNS,
  toSummary,
} from "@/lib/api-schemas/rentlink";

const PAGE = 20;

export const Route = createFileRoute("/api/public/properties")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listProperties",
        public: true,
        input: z.object({
          q: z.string().max(120).optional(),
          district: z.string().max(80).optional(),
          propertyType: PropertyType.optional(),
          minPrice: z.number().int().min(0).optional(),
          maxPrice: z.number().int().min(0).optional(),
          minBedrooms: z.number().int().min(0).max(30).optional(),
          sort: z.enum(["newest", "price_asc", "price_desc"]).optional(),
          offset: z.number().int().min(0).max(100000).optional(),
        }),
        output: z.object({ properties: z.array(PropertySummary), nextOffset: z.number().int().nullable() }),
        handler: async ({ input, supabase, userId }) => {
          if (input.minPrice !== undefined && input.maxPrice !== undefined && input.minPrice > input.maxPrice) {
            throw apiError(400, "The minimum rent is higher than the maximum rent");
          }
          let query = supabase.from("properties").select(SUMMARY_COLUMNS).eq("status", PUBLIC_SEARCH_STATUS);
          const term = cleanSearchTerm(input.q);
          if (term) {
            query = query.or(
              `title.ilike.%${term}%,description.ilike.%${term}%,area.ilike.%${term}%,district.ilike.%${term}%`,
            );
          }
          if (input.district) query = query.eq("district", input.district);
          if (input.propertyType) query = query.eq("property_type", input.propertyType);
          if (input.minPrice !== undefined) query = query.gte("price_ugx", input.minPrice);
          if (input.maxPrice !== undefined) query = query.lte("price_ugx", input.maxPrice);
          if (input.minBedrooms !== undefined) query = query.gte("bedrooms", input.minBedrooms);
          if (input.sort === "price_asc") query = query.order("price_ugx", { ascending: true });
          else if (input.sort === "price_desc") query = query.order("price_ugx", { ascending: false });
          else query = query.order("created_at", { ascending: false });
          const offset = input.offset ?? 0;
          const { data, error } = await query.order("id", { ascending: true }).range(offset, offset + PAGE);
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
            properties: page.map((row) => toSummary(row, saved.has(row.id))),
            nextOffset: data.length > PAGE ? offset + PAGE : null,
          };
        },
      }),
      apiPost({
        name: "createProperty",
        input: PropertyFields.extend({ submit: z.boolean() }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("properties")
            .insert({
              owner_id: userId,
              title: input.title,
              description: input.description,
              property_type: input.propertyType,
              price_ugx: input.priceUgx,
              bedrooms: input.bedrooms,
              bathrooms: input.bathrooms,
              address: input.address,
              area: input.area,
              district: input.district,
              amenities: input.amenities,
              contact_phone: input.contactPhone,
              status: input.submit ? "under_review" : "draft",
            })
            .select("id")
            .single();
          if (error) throw error;
          return { id: data.id };
        },
      }),
    ),
  },
});
