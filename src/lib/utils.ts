import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysIso(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export const PROPERTY_DEADLINE_FIELDS = [
  ["erts_bba_expiration", "ERTS / BBA"],
  ["seller_disclosure_deadline", "Seller disclosure"],
  ["due_diligence_deadline", "Due diligence"],
  ["finance_deadline", "Finance"],
  ["appraisal_deadline", "Appraisal"],
  ["settlement_deadline", "Settlement"],
] as const;

export type PropertyDeadline = {
  key: (typeof PROPERTY_DEADLINE_FIELDS)[number][0];
  label: string;
  date: string;
  overdue: boolean;
};

export function upcomingPropertyDeadlines(
  property: Partial<Record<(typeof PROPERTY_DEADLINE_FIELDS)[number][0], string | null>>,
  today = todayIso(),
  withinDays = 7,
) {
  const horizon = addDaysIso(withinDays);
  return PROPERTY_DEADLINE_FIELDS.flatMap(([key, label]) => {
    const date = property[key];
    if (!date || date > horizon) return [];
    return [{ key, label, date, overdue: date < today } satisfies PropertyDeadline];
  }).sort((a, b) => a.date.localeCompare(b.date));
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export { normalizePhone } from "@/lib/phone";
