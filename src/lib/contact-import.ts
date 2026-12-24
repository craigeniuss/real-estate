import { CONTACT_STATUSES, type ContactStatus } from "@/lib/constants";
import { normalizeLetterGroupName } from "@/lib/groups";

export const CONTACT_IMPORT_MAX_ROWS = 500;
export const CONTACT_IMPORT_MAX_CHARS = 1_000_000;

export type ContactImportPreviewRow = {
  rowNumber: number;
  name: string;
  phone: string;
  email: string;
  status: string;
  notes: string;
  followUpDate: string;
  letterGroup: string;
  skip: boolean;
  skipReason: string | null;
};

export type ContactImportPreview = {
  headers: string[];
  mapped: {
    name: boolean;
    phone: boolean;
    email: boolean;
    status: boolean;
    notes: boolean;
    followUpDate: boolean;
    letterGroup: boolean;
  };
  rows: ContactImportPreviewRow[];
  importableCount: number;
  skippedCount: number;
};

const HEADER_ALIASES: Record<keyof ContactImportPreview["mapped"], string[]> = {
  name: ["name", "full name", "contact", "contact name", "fullname"],
  phone: ["phone", "phone number", "mobile", "cell", "telephone", "phone 1"],
  email: ["email", "e mail", "email address", "e-mail"],
  status: ["status", "contact status"],
  notes: ["notes", "note", "comments", "comment"],
  followUpDate: [
    "follow up date",
    "follow up",
    "followup",
    "followup date",
    "follow-up",
    "follow-up date",
    "follow_up",
    "follow_up_date",
  ],
  letterGroup: ["letter group", "letter", "group", "group name"],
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

const STATUS_ALIASES: Record<string, ContactStatus> = {
  "active clients": "Active Clients",
  "active client": "Active Clients",
  active: "Active Clients",
  "past clients": "Past Clients",
  "past client": "Past Clients",
  past: "Past Clients",
  soi: "SOI",
  "sphere of influence": "SOI",
  "not right now": "Not Right Now",
  later: "Not Right Now",
  a: "A",
  b: "B",
  c: "C",
  d: "D",
};

export function resolveImportStatus(value: string): ContactStatus {
  const trimmed = value.trim();
  if (!trimmed) return "A";
  const exact = CONTACT_STATUSES.find((status) => status.toLowerCase() === trimmed.toLowerCase());
  if (exact) return exact;
  return STATUS_ALIASES[trimmed.toLowerCase()] ?? "A";
}

export function parseImportDate(value: string) {
  const text = value.trim();
  if (!text) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const slash = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slash) {
    const month = slash[1].padStart(2, "0");
    const day = slash[2].padStart(2, "0");
    return `${slash[3]}-${month}-${day}`;
  }
  return null;
}

export function parseContactImportCsv(text: string): ContactImportPreview {
  if (text.length > CONTACT_IMPORT_MAX_CHARS) {
    throw new Error("That CSV is too large to import.");
  }
  const records = parseCsvRecords(text);
  if (records.length === 0) {
    throw new Error("The CSV file is empty.");
  }
  const headers = records[0].map((header) => header.replace(/^\uFEFF/, "").trim());
  const indexes = {
    name: columnIndex(headers, HEADER_ALIASES.name),
    phone: columnIndex(headers, HEADER_ALIASES.phone),
    email: columnIndex(headers, HEADER_ALIASES.email),
    status: columnIndex(headers, HEADER_ALIASES.status),
    notes: columnIndex(headers, HEADER_ALIASES.notes),
    followUpDate: columnIndex(headers, HEADER_ALIASES.followUpDate),
    letterGroup: columnIndex(headers, HEADER_ALIASES.letterGroup),
  };
  if (indexes.name < 0) {
    throw new Error("The CSV needs a name column.");
  }

  const dataRows = records.slice(1, CONTACT_IMPORT_MAX_ROWS + 1);
  if (records.length - 1 > CONTACT_IMPORT_MAX_ROWS) {
    throw new Error(`Import up to ${CONTACT_IMPORT_MAX_ROWS} contacts at a time.`);
  }

  const rows = dataRows.map((record, index) => {
    const name = cell(record, indexes.name);
    const followUpRaw = cell(record, indexes.followUpDate);
    const followUpDate = parseImportDate(followUpRaw) ?? "";
    const statusRaw = cell(record, indexes.status);
    const skip = !name;
    return {
      rowNumber: index + 2,
      name,
      phone: cell(record, indexes.phone),
      email: cell(record, indexes.email),
      status: resolveImportStatus(statusRaw),
      notes: cell(record, indexes.notes),
      followUpDate,
      letterGroup: normalizeLetterGroupName(cell(record, indexes.letterGroup)) ?? "",
      skip,
      skipReason: skip ? "Missing name" : followUpRaw && !followUpDate ? "Follow-up date ignored" : null,
    } satisfies ContactImportPreviewRow;
  });

  return {
    headers,
    mapped: {
      name: indexes.name >= 0,
      phone: indexes.phone >= 0,
      email: indexes.email >= 0,
      status: indexes.status >= 0,
      notes: indexes.notes >= 0,
      followUpDate: indexes.followUpDate >= 0,
      letterGroup: indexes.letterGroup >= 0,
    },
    rows,
    importableCount: rows.filter((row) => !row.skip).length,
    skippedCount: rows.filter((row) => row.skip).length,
  };
}
