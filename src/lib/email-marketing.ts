import { isValidEmail, normalizeEmail } from "@/lib/email";
import { formatCurrency } from "@/lib/utils";
import type { Property } from "@/lib/types";

export const EMAIL_SUBSCRIBER_STATUSES = ["subscribed", "unsubscribed"] as const;
export type EmailSubscriberStatus = (typeof EMAIL_SUBSCRIBER_STATUSES)[number];

export const EMAIL_BLOCK_TYPES = ["heading", "text", "image", "button", "property"] as const;
export type EmailBlockType = (typeof EMAIL_BLOCK_TYPES)[number];

export const EMAIL_IMPORT_MAX_ROWS = 500;
export const EMAIL_IMPORT_MAX_CHARS = 1_000_000;

export type EmailList = {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
  subscriber_count: number;
};

export type EmailTag = {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
};

export type EmailSubscriber = {
  id: string;
  user_id: string;
  name: string;
  email: string;
  status: EmailSubscriberStatus;
  created_at: string;
  updated_at: string;
  list_ids: string[];
  tags: EmailTag[];
};

export type EmailHeadingBlock = { id: string; type: "heading"; text: string };
export type EmailTextBlock = { id: string; type: "text"; text: string };
export type EmailImageBlock = { id: string; type: "image"; url: string; alt: string };
export type EmailButtonBlock = { id: string; type: "button"; label: string; url: string };
export type EmailPropertyBlock = {
  id: string;
  type: "property";
  propertyId: string | null;
  address: string;
  price: string;
  imageUrl: string;
  beds: string;
  baths: string;
};

export type EmailBlock =
  | EmailHeadingBlock
  | EmailTextBlock
  | EmailImageBlock
  | EmailButtonBlock
  | EmailPropertyBlock;

export const EMAIL_TEMPLATE_CATEGORIES = [
  "Just Listed",
  "Just Sold",
  "Market Update",
  "Past Client Check-in",
  "Buyer Alert",
  "Recruiting",
] as const;

export type EmailTemplateCategory = (typeof EMAIL_TEMPLATE_CATEGORIES)[number];

export type EmailTemplate = {
  id: string;
  user_id: string;
  name: string;
  category: EmailTemplateCategory | null;
  subject: string;
  blocks: EmailBlock[];
  created_at: string;
  updated_at: string;
};

export type EmailPropertyOption = {
  id: string;
  address: string;
  price: number | null;
  beds: number | null;
  baths: number | null;
  imageUrl: string | null;
};

export type EmailMergeContext = {
  first_name: string;
  address: string;
  price: string;
  beds: string;
  baths: string;
};

export type EmailImportPreviewRow = {
  rowNumber: number;
  name: string;
  email: string;
  tags: string[];
  status: EmailSubscriberStatus;
  skip: boolean;
  skipReason: string | null;
};

export type EmailImportPreview = {
  headers: string[];
  mapped: {
    name: boolean;
    email: boolean;
    tags: boolean;
    status: boolean;
  };
  rows: EmailImportPreviewRow[];
  importableCount: number;
  skippedCount: number;
};

export const EMAIL_MERGE_TAGS = [
  { tag: "{{first_name}}", label: "First name" },
  { tag: "{{address}}", label: "Address" },
  { tag: "{{price}}", label: "Price" },
  { tag: "{{beds}}", label: "Beds" },
  { tag: "{{baths}}", label: "Baths" },
] as const;

const HEADER_ALIASES = {
  name: ["name", "full name", "contact", "contact name", "fullname", "first name"],
  email: ["email", "e mail", "email address", "e-mail"],
  tags: ["tags", "tag", "labels", "label"],
  status: ["status", "subscription", "subscribed"],
};

function normalizeHeader(value: string) {
  return value
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

function parseCsvRecords(text: string) {
  const source = text.replace(/^\uFEFF/, "");
  const records: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];
    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      continue;
    }
    if (char === ",") {
      row.push(field);
      field = "";
      continue;
    }
    if (char === "\n" || char === "\r") {
      if (char === "\r" && next === "\n") index += 1;
      row.push(field);
      field = "";
      if (row.some((value) => value.trim())) records.push(row);
      row = [];
      continue;
    }
    field += char;
  }
  row.push(field);
  if (row.some((value) => value.trim())) records.push(row);
  return records;
}

function columnIndex(headers: string[], aliases: string[]) {
  const normalizedAliases = aliases.map((alias) => normalizeHeader(alias));
  return headers.findIndex((header) => normalizedAliases.includes(normalizeHeader(header)));
}

function cell(row: string[], index: number) {
  if (index < 0) return "";
  return (row[index] ?? "").trim();
}

export function parseTagNames(value: string) {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const part of value.split(/[;,]/)) {
    const name = part.trim().replace(/\s+/g, " ");
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name.slice(0, 40));
  }
  return names;
}

export function resolveSubscriberStatus(value: string): EmailSubscriberStatus {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return "subscribed";
  if (["unsubscribed", "unsubscribe", "opted out", "opt-out", "no"].includes(trimmed)) {
    return "unsubscribed";
  }
  return "subscribed";
}

export function firstNameFrom(name: string) {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return first || "there";
}

export function applyMergeTags(text: string, context: EmailMergeContext) {
  return text
    .replaceAll("{{first_name}}", context.first_name)
    .replaceAll("{{address}}", context.address)
    .replaceAll("{{price}}", context.price)
    .replaceAll("{{beds}}", context.beds)
    .replaceAll("{{baths}}", context.baths);
}

export function defaultMergeContext(
  property?: EmailPropertyOption | null,
  subscriberName?: string | null,
): EmailMergeContext {
  return {
    first_name: subscriberName ? firstNameFrom(subscriberName) : "Alex",
    address: property?.address || "1842 Blake Street, Denver, CO",
    price: property ? formatCurrency(property.price) : "$625,000",
    beds: property?.beds != null ? String(property.beds) : "3",
    baths: property?.baths != null ? String(property.baths) : "2",
  };
}

export function isEmailTemplateCategory(value: string): value is EmailTemplateCategory {
  return (EMAIL_TEMPLATE_CATEGORIES as readonly string[]).includes(value);
}

export function propertyOptionFrom(
  property: Property,
  imageUrl: string | null,
): EmailPropertyOption {
  return {
    id: property.id,
    address: property.address,
    price: property.price,
    beds: property.beds,
    baths: property.baths,
    imageUrl,
  };
}

export function newBlockId() {
  return crypto.randomUUID();
}

export function emptyBlock(type: EmailBlockType): EmailBlock {
  const id = newBlockId();
  if (type === "heading") return { id, type, text: "New listing for {{first_name}}" };
  if (type === "text") {
    return {
      id,
      type,
      text: "Hi {{first_name}}, {{address}} is available at {{price}}.",
    };
  }
  if (type === "image") return { id, type, url: "", alt: "Listing photo" };
  if (type === "button") return { id, type, label: "View listing", url: "https://" };
  return {
    id,
    type: "property",
    propertyId: null,
    address: "{{address}}",
    price: "{{price}}",
    imageUrl: "",
    beds: "",
    baths: "",
  };
}

export function starterTemplateBlocks(): EmailBlock[] {
  return [emptyBlock("heading"), emptyBlock("text"), emptyBlock("property"), emptyBlock("button")];
}

export function normalizeBlocks(value: unknown): EmailBlock[] {
  if (!Array.isArray(value)) return [];
  const blocks: EmailBlock[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const block = item as Record<string, unknown>;
    const id = typeof block.id === "string" && block.id ? block.id : newBlockId();
    const type = block.type;
    if (type === "heading" || type === "text") {
      blocks.push({ id, type, text: String(block.text ?? "") });
      continue;
    }
    if (type === "image") {
      blocks.push({ id, type, url: String(block.url ?? ""), alt: String(block.alt ?? "") });
      continue;
    }
    if (type === "button") {
      blocks.push({
        id,
        type,
        label: String(block.label ?? "View listing"),
        url: String(block.url ?? ""),
      });
      continue;
    }
    if (type === "property") {
      blocks.push({
        id,
        type,
        propertyId: typeof block.propertyId === "string" ? block.propertyId : null,
        address: String(block.address ?? ""),
        price: String(block.price ?? ""),
        imageUrl: String(block.imageUrl ?? ""),
        beds: String(block.beds ?? ""),
        baths: String(block.baths ?? ""),
      });
    }
  }
  return blocks;
}

export function parseEmailImportCsv(text: string): EmailImportPreview {
  if (text.length > EMAIL_IMPORT_MAX_CHARS) {
    throw new Error("That CSV is too large to import.");
  }
  const records = parseCsvRecords(text);
  if (records.length === 0) {
    throw new Error("The CSV file is empty.");
  }
  const headers = records[0].map((header) => header.replace(/^\uFEFF/, "").trim());
  const indexes = {
    name: columnIndex(headers, HEADER_ALIASES.name),
    email: columnIndex(headers, HEADER_ALIASES.email),
    tags: columnIndex(headers, HEADER_ALIASES.tags),
    status: columnIndex(headers, HEADER_ALIASES.status),
  };
  if (indexes.email < 0) {
    throw new Error("The CSV needs an email column.");
  }
  if (records.length - 1 > EMAIL_IMPORT_MAX_ROWS) {
    throw new Error(`Import up to ${EMAIL_IMPORT_MAX_ROWS} subscribers at a time.`);
  }

  const rows = records.slice(1).map((record, index) => {
    const email = normalizeEmail(cell(record, indexes.email));
    const name = cell(record, indexes.name) || email.split("@")[0] || "";
    const skip = !isValidEmail(email) || !name;
    return {
      rowNumber: index + 2,
      name,
      email,
      tags: parseTagNames(cell(record, indexes.tags)),
      status: resolveSubscriberStatus(cell(record, indexes.status)),
      skip,
      skipReason: skip ? (!email || !isValidEmail(email) ? "Missing or invalid email" : "Missing name") : null,
    } satisfies EmailImportPreviewRow;
  });

  return {
    headers,
    mapped: {
      name: indexes.name >= 0,
      email: indexes.email >= 0,
      tags: indexes.tags >= 0,
      status: indexes.status >= 0,
    },
    rows,
    importableCount: rows.filter((row) => !row.skip).length,
    skippedCount: rows.filter((row) => row.skip).length,
  };
}

export function isMissingRelation(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /does not exist|schema cache|could not find the table/i.test(message)
  );
}
