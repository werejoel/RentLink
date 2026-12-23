import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import type { ListPropertiesInput } from "./api.gen";
import type { PropertyTypeValue } from "./format";

export interface Filters {
  q: string;
  propertyType: PropertyTypeValue | null;
  district: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  minBedrooms: number | null;
  sort: "newest" | "price_asc" | "price_desc";
}

export const noFilters: Filters = {
  q: "",
  propertyType: null,
  district: null,
  minPrice: null,
  maxPrice: null,
  minBedrooms: null,
  sort: "newest",
};

const KEY = "rentlink.filters.v1";
let current: Filters = noFilters;
const listeners = new Set<() => void>();

// The last search is remembered, so the person's area and budget are there next time.
void AsyncStorage.getItem(KEY)
  .then((stored) => {
    if (!stored) return;
    current = { ...noFilters, ...(JSON.parse(stored) as Partial<Filters>), q: "" };
    for (const listener of listeners) listener();
  })
  .catch(() => undefined);

export function setFilters(changes: Partial<Filters>) {
  current = { ...current, ...changes };
  for (const listener of listeners) listener();
  void AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => undefined);
}

export function useFilters(): Filters {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => current,
    () => current,
  );
}

/** How many choices narrow the list, not counting the search words and the type chips shown beside it. */
export function countExtraFilters(filters: Filters): number {
  return [filters.district, filters.minPrice, filters.maxPrice, filters.minBedrooms].filter((v) => v !== null).length;
}

export function toSearchInput(filters: Filters, offset: number): ListPropertiesInput {
  const input: ListPropertiesInput = { sort: filters.sort, offset };
  if (filters.q.trim()) input.q = filters.q.trim();
  if (filters.propertyType) input.propertyType = filters.propertyType;
  if (filters.district) input.district = filters.district;
  if (filters.minPrice !== null) input.minPrice = filters.minPrice;
  if (filters.maxPrice !== null) input.maxPrice = filters.maxPrice;
  if (filters.minBedrooms !== null) input.minBedrooms = filters.minBedrooms;
  return input;
}
