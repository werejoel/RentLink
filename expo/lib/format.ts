// Display helpers. Rent is always whole Ugandan Shillings.

export function groupThousands(amount: number): string {
  return Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatUgx(amount: number): string {
  return `UGX ${groupThousands(amount)}`;
}

/** Reads rent the way people type it: "850,000", "UGX 1 200 000", "850k", "1.5m". Null when it is not an amount. */
export function parseUgx(text: string): number | null {
  const cleaned = text.toLowerCase().replace(/ugx|shs?|\/=|[\s,]/g, "");
  const match = /^(\d+(?:\.\d+)?)(k|m)?$/.exec(cleaned);
  if (!match) return null;
  const value = Number(match[1]) * (match[2] === "m" ? 1_000_000 : match[2] === "k" ? 1_000 : 1);
  return Number.isFinite(value) && value > 0 ? Math.round(value) : null;
}

const typeLabels: Record<string, string> = {
  apartment: "Apartment",
  house: "House",
  studio: "Studio",
  single_room: "Single room",
  hostel: "Hostel",
  commercial: "Commercial",
};
export const propertyTypes = ["apartment", "house", "studio", "single_room", "hostel", "commercial"] as const;
export type PropertyTypeValue = (typeof propertyTypes)[number];

export function typeLabel(type: string): string {
  return typeLabels[type] ?? "Other";
}

const statusLabels: Record<string, string> = {
  draft: "Draft",
  under_review: "Under review",
  available: "Available",
  reserved: "Reserved",
  occupied: "Occupied",
  rejected: "Not approved",
  suspended: "Suspended",
};

export function statusLabel(status: string): string {
  return statusLabels[status] ?? "Other";
}

const enquiryLabels: Record<string, string> = { new: "Sent", responded: "Responded", closed: "Closed" };

export function enquiryLabel(status: string): string {
  return enquiryLabels[status] ?? "Other";
}

/** Listing photos are stored as paths on the app's own host or as full links. */
export function photoUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.startsWith("/") ? `${process.env.EXPO_PUBLIC_LOVABLE_API_URL ?? ""}${url}` : url;
}

export function daysAgo(iso: string, now: Date = new Date()): string {
  const days = Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
