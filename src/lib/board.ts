import { CONTACT_STATUSES, PROPERTY_STAGES, type ContactStatus, type PropertyStage } from "@/lib/constants";

export const CONTACT_STATUS_COLORS: Record<ContactStatus, string> = {
  "Active Clients": "#00c875",
  A: "#579bfc",
  B: "#fdab3d",
  C: "#ff642e",
  D: "#e2445c",
  "Past Clients": "#9d50dd",
  SOI: "#007eb5",
  "Not Right Now": "#c4c4c4",
};

export const PROPERTY_STAGE_COLORS: Record<PropertyStage, string> = {
  lease: "#579bfc",
  hopeful: "#9aadbd",
  "coming soon": "#fdab3d",
  active: "#00c875",
  negotiation: "#ff642e",
  "under contract": "#a25ddc",
  closing: "#007eb5",
  sold: "#037f4c",
  cancelled: "#e2445c",
};

export const PUBLIC_LISTING_COLORS = {
  public: "#00c875",
  private: "#c4c4c4",
} as const;

export function contactStatusColor(status: ContactStatus) {
  return CONTACT_STATUS_COLORS[status] ?? "#c4c4c4";
}

export function propertyStageColor(stage: PropertyStage) {
  return PROPERTY_STAGE_COLORS[stage] ?? "#c4c4c4";
}

export function isContactStatus(value: string): value is ContactStatus {
  return (CONTACT_STATUSES as readonly string[]).includes(value);
}

export function isPropertyStage(value: string): value is PropertyStage {
  return (PROPERTY_STAGES as readonly string[]).includes(value);
}

export type PhotoSummary = {
  count: number;
  heroUrl: string | null;
};

export const CONTACT_RELATIONSHIPS = [
  "Related",
  "Spouse",
  "Partner",
  "Family",
  "Lender",
  "Attorney",
  "Referral",
] as const;

export type ContactRelationshipLabel = (typeof CONTACT_RELATIONSHIPS)[number];

export const CONTACT_BOARD_FIELDS = [
  "name",
  "status",
  "phone",
  "phone_2",
  "email",
  "email_2",
  "last_touch",
  "follow_up_date",
  "group_id",
  "source",
  "birthday",
  "home_anniversary",
  "tier",
] as const;

export type ContactBoardField = (typeof CONTACT_BOARD_FIELDS)[number];

export const PROPERTY_BOARD_FIELDS = [
  "address",
  "stage",
  "price",
  "beds",
  "baths",
  "square_feet",
  "property_type",
  "settlement_deadline",
  "due_diligence_deadline",
  "public_visible",
] as const;

export type PropertyBoardField = (typeof PROPERTY_BOARD_FIELDS)[number];

export const BOARD_KINDS = ["contacts", "properties"] as const;

export type BoardKind = (typeof BOARD_KINDS)[number];

export function isBoardKind(value: string): value is BoardKind {
  return (BOARD_KINDS as readonly string[]).includes(value);
}

export function customColumnKey(id: string) {
  return `custom:${id}`;
}

export function customColumnId(key: string) {
  return key.startsWith("custom:") ? key.slice("custom:".length) : null;
}

export const BOARD_COLUMN_TYPES = [
  "text",
  "number",
  "date",
  "checkbox",
  "link",
  "file",
  "phone",
  "email",
  "address",
] as const;

export type BoardColumnType = (typeof BOARD_COLUMN_TYPES)[number];

export const BOARD_COLUMN_TYPE_LABELS: Record<BoardColumnType, string> = {
  text: "Text",
  number: "Number",
  date: "Date",
  checkbox: "Checkbox",
  link: "Link",
  file: "File",
  phone: "Phone",
  email: "Email",
  address: "Address",
};

export function isBoardColumnType(value: string): value is BoardColumnType {
  return (BOARD_COLUMN_TYPES as readonly string[]).includes(value);
}

export function normalizeBoardColumnType(value: unknown): BoardColumnType {
  return typeof value === "string" && isBoardColumnType(value) ? value : "text";
}

export function normalizeContactTag(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export function contactTagKey(value: string) {
  return normalizeContactTag(value).toLowerCase();
}
