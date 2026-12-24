import {
  CONTACT_TIERS,
  CONTACT_TYPES,
  type ContactTier,
  type ContactType,
} from "@/lib/constants";
import type { Contact } from "@/lib/types";

export function isContactType(value: string): value is ContactType {
  return (CONTACT_TYPES as readonly string[]).includes(value);
}

export function isContactTier(value: string | null | undefined): value is ContactTier {
  return Boolean(value) && (CONTACT_TIERS as readonly string[]).includes(value as string);
}

export function normalizeContactTypes(values: unknown): ContactType[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<ContactType>();
  for (const value of values) {
    if (typeof value === "string" && isContactType(value)) seen.add(value);
  }
  return CONTACT_TYPES.filter((type) => seen.has(type));
}

export function contactUsesTier(contact: Pick<Contact, "types" | "status">) {
  return (
    contact.types.includes("SOI") ||
    contact.types.includes("Past Client") ||
    contact.status === "SOI" ||
    contact.status === "Past Clients"
  );
}

export function monthDay(value: string | null | undefined) {
  if (!value || value.length < 10) return null;
  return value.slice(5, 10);
}

export function addDaysIsoFrom(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function monthDayOccursWithin(value: string | null | undefined, today: string, withinDays: number) {
  const target = monthDay(value);
  if (!target) return false;
  for (let offset = 0; offset <= withinDays; offset += 1) {
    if (monthDay(addDaysIsoFrom(today, offset)) === target) return true;
  }
  return false;
}

export function daysUntilMonthDay(value: string | null | undefined, today: string) {
  const target = monthDay(value);
  if (!target) return null;
  for (let offset = 0; offset <= 366; offset += 1) {
    if (monthDay(addDaysIsoFrom(today, offset)) === target) return offset;
  }
  return null;
}

export function isNewLead(
  contact: Pick<Contact, "types" | "created_at"> & { tags?: string[] },
  today: string,
  withinDays = 14,
) {
  const taggedLead =
    contact.types.includes("Lead") ||
    (contact.tags ?? []).some((tag) => tag.toLowerCase() === "lead");
  if (!taggedLead) return false;
  const created = contact.created_at.slice(0, 10);
  return created >= addDaysIsoFrom(today, -withinDays);
}

export function normalizeContact(row: Contact): Contact {
  return {
    ...row,
    types: normalizeContactTypes(row.types),
    source: row.source ?? null,
    birthday: row.birthday ?? null,
    home_anniversary: row.home_anniversary ?? null,
    tier: isContactTier(row.tier) ? row.tier : null,
  };
}

export function parseTagList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
