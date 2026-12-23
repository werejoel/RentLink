// Schemas and row mappers shared by the phone app's operations. Imports no server module.
import { z } from "zod/v4";

export const PropertyType = z.enum(["apartment", "house", "studio", "single_room", "hostel", "commercial"]);
export const ListingStatus = z.enum(["draft", "under_review", "available", "reserved", "occupied", "rejected", "suspended"]);
export const EnquiryStatus = z.enum(["new", "responded", "closed"]);
export const Role = z.enum(["tenant", "landlord", "agent", "admin"]);

const timestamp = z.iso.datetime({ offset: true });

export const PropertySummary = z.object({
  id: z.uuid(),
  title: z.string(),
  propertyType: PropertyType,
  priceUgx: z.number().int(),
  bedrooms: z.number().int(),
  bathrooms: z.number().int(),
  area: z.string(),
  district: z.string(),
  imageUrl: z.string().nullable(),
  status: ListingStatus,
  isVerified: z.boolean(),
  isSample: z.boolean(),
  saved: z.boolean(),
  createdAt: timestamp,
});

export const PropertyDetail = PropertySummary.extend({
  description: z.string(),
  address: z.string(),
  amenities: z.array(z.string()),
  imageUrls: z.array(z.string()),
  // Only sent to signed-in people.
  contactPhone: z.string().nullable(),
  isOwner: z.boolean(),
  reviewNote: z.string().nullable(),
});

export const OwnListing = PropertySummary.extend({ reviewNote: z.string().nullable() });

export const Enquiry = z.object({
  id: z.uuid(),
  propertyId: z.uuid(),
  propertyTitle: z.string(),
  propertyArea: z.string(),
  imageUrl: z.string().nullable(),
  contactName: z.string(),
  contactPhone: z.string().nullable(),
  message: z.string(),
  preferredViewingAt: timestamp.nullable(),
  status: EnquiryStatus,
  createdAt: timestamp,
});

export const PropertyFields = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(4000),
  propertyType: PropertyType,
  priceUgx: z.number().int().positive().max(2_000_000_000),
  bedrooms: z.number().int().min(0).max(30),
  bathrooms: z.number().int().min(0).max(30),
  address: z.string().trim().max(200),
  area: z.string().trim().min(2).max(80),
  district: z.string().trim().min(2).max(80),
  amenities: z.array(z.string().trim().min(1).max(40)).max(20),
  contactPhone: z.string().trim().max(30).nullable(),
});

export const SUMMARY_COLUMNS =
  "id, owner_id, title, property_type, price_ugx, bedrooms, bathrooms, area, district, image_urls, status, is_verified, is_sample, created_at" as const;
export const DETAIL_COLUMNS =
  "id, owner_id, title, description, address, amenities, property_type, price_ugx, bedrooms, bathrooms, area, district, image_urls, status, is_verified, is_sample, created_at" as const;

export interface SummaryRow {
  id: string;
  title: string;
  property_type: z.infer<typeof PropertyType>;
  price_ugx: number;
  bedrooms: number;
  bathrooms: number;
  area: string;
  district: string;
  image_urls: string[];
  status: z.infer<typeof ListingStatus>;
  is_verified: boolean;
  is_sample: boolean;
  created_at: string;
}

export function isoTime(value: string): string {
  return new Date(value).toISOString();
}

export function toSummary(row: SummaryRow, saved: boolean): z.input<typeof PropertySummary> {
  return {
    id: row.id,
    title: row.title,
    propertyType: row.property_type,
    priceUgx: row.price_ugx,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    area: row.area,
    district: row.district,
    imageUrl: row.image_urls[0] ?? null,
    status: row.status,
    isVerified: row.is_verified,
    isSample: row.is_sample,
    saved,
    createdAt: isoTime(row.created_at),
  };
}

// Who may move a listing where, for people who are not reviewers. The database enforces the same rule.
export function ownerMayChangeStatus(from: z.infer<typeof ListingStatus>, to: z.infer<typeof ListingStatus>): boolean {
  if (from === to) return true;
  const live = ["available", "reserved", "occupied"];
  if (live.includes(from)) return live.includes(to) || to === "draft";
  if (from === "draft" || from === "rejected") return to === "draft" || to === "under_review";
  if (from === "under_review") return to === "draft";
  return false;
}

// Public search only ever returns Available homes (business rule BR-004).
export const PUBLIC_SEARCH_STATUS = "available" as const;

export function cleanSearchTerm(q: string | undefined): string {
  return (q ?? "").replace(/[,()%*\\"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}
