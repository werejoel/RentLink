// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface AddFavouriteInput {
  propertyId: string;
}
export interface AddFavouriteOutput {
  propertyId: string;
  saved: boolean;
}
export function addFavourite(input: AddFavouriteInput): Promise<AddFavouriteOutput> {
  return api.post<AddFavouriteOutput>(`/api/public/favourites`, input);
}

export interface CreateEnquiryInput {
  propertyId: string;
  message: string;
  preferredViewingAt: string | null;
}
export interface CreateEnquiryOutput {
  id: string;
}
export function createEnquiry(input: CreateEnquiryInput): Promise<CreateEnquiryOutput> {
  return api.post<CreateEnquiryOutput>(`/api/public/enquiries`, input);
}

export interface CreatePropertyInput {
  title: string;
  description: string;
  propertyType: "apartment" | "house" | "studio" | "single_room" | "hostel" | "commercial";
  priceUgx: number;
  bedrooms: number;
  bathrooms: number;
  address: string;
  area: string;
  district: string;
  /**
   * @maxItems 20
   */
  amenities: string[];
  contactPhone: string | null;
  submit: boolean;
}
export interface CreatePropertyOutput {
  id: string;
}
export function createProperty(input: CreatePropertyInput): Promise<CreatePropertyOutput> {
  return api.post<CreatePropertyOutput>(`/api/public/properties`, input);
}

export interface CreateReportInput {
  propertyId: string;
  reason: "suspicious" | "inaccurate" | "duplicate" | "inappropriate" | "other";
  details: string;
}
export interface CreateReportOutput {
  id: string;
}
export function createReport(input: CreateReportInput): Promise<CreateReportOutput> {
  return api.post<CreateReportOutput>(`/api/public/reports`, input);
}

export interface DeleteAccountOutput {
  deleted: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/me`);
}

export interface DeletePropertyInput {
  id: string;
}
export interface DeletePropertyOutput {
  id: string;
}
export function deleteProperty(input: DeletePropertyInput): Promise<DeletePropertyOutput> {
  const { id, ...rest } = input;
  return api.delete<DeletePropertyOutput>(`/api/public/properties/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetMeOutput {
  id: string;
  fullName: string;
  phone: string | null;
  roles: ("tenant" | "landlord" | "agent" | "admin" | "__unknown__")[];
}
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`).then((data) => _knownEnums(data, {"props":{"roles":{"items":{"enum":["tenant","landlord","agent","admin"]}}}}) as GetMeOutput);
}

export interface GetPropertyInput {
  id: string;
}
export interface GetPropertyOutput {
  id: string;
  title: string;
  propertyType: "apartment" | "house" | "studio" | "single_room" | "hostel" | "commercial" | "__unknown__";
  priceUgx: number;
  bedrooms: number;
  bathrooms: number;
  area: string;
  district: string;
  imageUrl: string | null;
  status: "draft" | "under_review" | "available" | "reserved" | "occupied" | "rejected" | "suspended" | "__unknown__";
  isVerified: boolean;
  isSample: boolean;
  saved: boolean;
  createdAt: string;
  description: string;
  address: string;
  amenities: string[];
  imageUrls: string[];
  contactPhone: string | null;
  isOwner: boolean;
  reviewNote: string | null;
}
export function getProperty(input: GetPropertyInput): Promise<GetPropertyOutput> {
  const { id, ...rest } = input;
  return api.get<GetPropertyOutput>(`/api/public/properties/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"propertyType":{"enum":["apartment","house","studio","single_room","hostel","commercial"]},"status":{"enum":["draft","under_review","available","reserved","occupied","rejected","suspended"]}}}) as GetPropertyOutput);
}

export interface ListFavouritesOutput {
  properties: {
    id: string;
    title: string;
    propertyType: "apartment" | "house" | "studio" | "single_room" | "hostel" | "commercial" | "__unknown__";
    priceUgx: number;
    bedrooms: number;
    bathrooms: number;
    area: string;
    district: string;
    imageUrl: string | null;
    status: "draft" | "under_review" | "available" | "reserved" | "occupied" | "rejected" | "suspended" | "__unknown__";
    isVerified: boolean;
    isSample: boolean;
    saved: boolean;
    createdAt: string;
  }[];
}
export function listFavourites(): Promise<ListFavouritesOutput> {
  return api.get<ListFavouritesOutput>(`/api/public/favourites`).then((data) => _knownEnums(data, {"props":{"properties":{"items":{"props":{"propertyType":{"enum":["apartment","house","studio","single_room","hostel","commercial"]},"status":{"enum":["draft","under_review","available","reserved","occupied","rejected","suspended"]}}}}}}) as ListFavouritesOutput);
}

export interface ListMyEnquiriesOutput {
  enquiries: {
    id: string;
    propertyId: string;
    propertyTitle: string;
    propertyArea: string;
    imageUrl: string | null;
    contactName: string;
    contactPhone: string | null;
    message: string;
    preferredViewingAt: string | null;
    status: "new" | "responded" | "closed" | "__unknown__";
    createdAt: string;
  }[];
}
export function listMyEnquiries(): Promise<ListMyEnquiriesOutput> {
  return api.get<ListMyEnquiriesOutput>(`/api/public/enquiries`).then((data) => _knownEnums(data, {"props":{"enquiries":{"items":{"props":{"status":{"enum":["new","responded","closed"]}}}}}}) as ListMyEnquiriesOutput);
}

export interface ListMyListingsOutput {
  properties: {
    id: string;
    title: string;
    propertyType: "apartment" | "house" | "studio" | "single_room" | "hostel" | "commercial" | "__unknown__";
    priceUgx: number;
    bedrooms: number;
    bathrooms: number;
    area: string;
    district: string;
    imageUrl: string | null;
    status: "draft" | "under_review" | "available" | "reserved" | "occupied" | "rejected" | "suspended" | "__unknown__";
    isVerified: boolean;
    isSample: boolean;
    saved: boolean;
    createdAt: string;
    reviewNote: string | null;
  }[];
}
export function listMyListings(): Promise<ListMyListingsOutput> {
  return api.get<ListMyListingsOutput>(`/api/public/my-listings`).then((data) => _knownEnums(data, {"props":{"properties":{"items":{"props":{"propertyType":{"enum":["apartment","house","studio","single_room","hostel","commercial"]},"status":{"enum":["draft","under_review","available","reserved","occupied","rejected","suspended"]}}}}}}) as ListMyListingsOutput);
}

export interface ListPropertiesInput {
  q?: string;
  district?: string;
  propertyType?: "apartment" | "house" | "studio" | "single_room" | "hostel" | "commercial";
  minPrice?: number;
  maxPrice?: number;
  minBedrooms?: number;
  sort?: "newest" | "price_asc" | "price_desc";
  offset?: number;
}
export interface ListPropertiesOutput {
  properties: {
    id: string;
    title: string;
    propertyType: "apartment" | "house" | "studio" | "single_room" | "hostel" | "commercial" | "__unknown__";
    priceUgx: number;
    bedrooms: number;
    bathrooms: number;
    area: string;
    district: string;
    imageUrl: string | null;
    status: "draft" | "under_review" | "available" | "reserved" | "occupied" | "rejected" | "suspended" | "__unknown__";
    isVerified: boolean;
    isSample: boolean;
    saved: boolean;
    createdAt: string;
  }[];
  nextOffset: number | null;
}
export function listProperties(input: ListPropertiesInput = {}): Promise<ListPropertiesOutput> {
  return api.get<ListPropertiesOutput>(`/api/public/properties` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"properties":{"items":{"props":{"propertyType":{"enum":["apartment","house","studio","single_room","hostel","commercial"]},"status":{"enum":["draft","under_review","available","reserved","occupied","rejected","suspended"]}}}}}}) as ListPropertiesOutput);
}

export interface ListReceivedEnquiriesOutput {
  enquiries: {
    id: string;
    propertyId: string;
    propertyTitle: string;
    propertyArea: string;
    imageUrl: string | null;
    contactName: string;
    contactPhone: string | null;
    message: string;
    preferredViewingAt: string | null;
    status: "new" | "responded" | "closed" | "__unknown__";
    createdAt: string;
  }[];
}
export function listReceivedEnquiries(): Promise<ListReceivedEnquiriesOutput> {
  return api.get<ListReceivedEnquiriesOutput>(`/api/public/enquiries/received`).then((data) => _knownEnums(data, {"props":{"enquiries":{"items":{"props":{"status":{"enum":["new","responded","closed"]}}}}}}) as ListReceivedEnquiriesOutput);
}

export interface ListReviewQueueOutput {
  properties: {
    id: string;
    title: string;
    propertyType: "apartment" | "house" | "studio" | "single_room" | "hostel" | "commercial" | "__unknown__";
    priceUgx: number;
    bedrooms: number;
    bathrooms: number;
    area: string;
    district: string;
    imageUrl: string | null;
    status: "draft" | "under_review" | "available" | "reserved" | "occupied" | "rejected" | "suspended" | "__unknown__";
    isVerified: boolean;
    isSample: boolean;
    saved: boolean;
    createdAt: string;
  }[];
  openReports: number;
}
export function listReviewQueue(): Promise<ListReviewQueueOutput> {
  return api.get<ListReviewQueueOutput>(`/api/public/admin/review`).then((data) => _knownEnums(data, {"props":{"properties":{"items":{"props":{"propertyType":{"enum":["apartment","house","studio","single_room","hostel","commercial"]},"status":{"enum":["draft","under_review","available","reserved","occupied","rejected","suspended"]}}}}}}) as ListReviewQueueOutput);
}

export interface ModeratePropertyInput {
  id: string;
  decision: "approve" | "reject" | "suspend" | "request_changes";
  reason: string;
}
export interface ModeratePropertyOutput {
  id: string;
  status: "draft" | "under_review" | "available" | "reserved" | "occupied" | "rejected" | "suspended" | "__unknown__";
}
export function moderateProperty(input: ModeratePropertyInput): Promise<ModeratePropertyOutput> {
  const { id, ...rest } = input;
  return api.patch<ModeratePropertyOutput>(`/api/public/admin/properties/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"status":{"enum":["draft","under_review","available","reserved","occupied","rejected","suspended"]}}}) as ModeratePropertyOutput);
}

export interface RemoveFavouriteInput {
  propertyId: string;
}
export interface RemoveFavouriteOutput {
  propertyId: string;
  saved: boolean;
}
export function removeFavourite(input: RemoveFavouriteInput): Promise<RemoveFavouriteOutput> {
  return api.delete<RemoveFavouriteOutput>(`/api/public/favourites` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface UpdateEnquiryStatusInput {
  id: string;
  status: "new" | "responded" | "closed";
}
export interface UpdateEnquiryStatusOutput {
  id: string;
  status: "new" | "responded" | "closed" | "__unknown__";
}
export function updateEnquiryStatus(input: UpdateEnquiryStatusInput): Promise<UpdateEnquiryStatusOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateEnquiryStatusOutput>(`/api/public/enquiries/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"status":{"enum":["new","responded","closed"]}}}) as UpdateEnquiryStatusOutput);
}

export interface UpdateProfileInput {
  fullName: string;
  phone: string | null;
}
export interface UpdateProfileOutput {
  fullName: string;
  phone: string | null;
}
export function updateProfile(input: UpdateProfileInput): Promise<UpdateProfileOutput> {
  return api.patch<UpdateProfileOutput>(`/api/public/me`, input);
}

export interface UpdatePropertyInput {
  title?: string;
  description?: string;
  propertyType?: "apartment" | "house" | "studio" | "single_room" | "hostel" | "commercial";
  priceUgx?: number;
  bedrooms?: number;
  bathrooms?: number;
  address?: string;
  area?: string;
  district?: string;
  /**
   * @maxItems 20
   */
  amenities?: string[];
  contactPhone?: string | null;
  id: string;
  status?: "draft" | "under_review" | "available" | "reserved" | "occupied";
}
export interface UpdatePropertyOutput {
  id: string;
}
export function updateProperty(input: UpdatePropertyInput): Promise<UpdatePropertyOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdatePropertyOutput>(`/api/public/properties/${encodeURIComponent(String(id))}`, rest);
}
