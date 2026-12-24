import {
  isOwnedBoardColumnFilePath,
  parseBoardColumnFile,
  serializeBoardColumnFile,
} from "@/lib/board-column-files";
import { isValidEmail, normalizeEmail } from "@/lib/email";
import { displayPhone, formatPhoneInput, normalizePhone } from "@/lib/phone";
import type { BoardColumnType } from "@/lib/board";

export function normalizeLinkValue(value: string) {
  const text = value.trim();
  if (!text) return "";
  const withProtocol = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error("Enter a valid link.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Enter a valid link.");
  }
  return parsed.toString();
}

export function displayPhoneValue(value: string) {
  const normalized = normalizePhone(value);
  return normalized ? displayPhone(normalized) : formatPhoneInput(value) || value;
}

export function telHref(value: string) {
  const normalized = normalizePhone(value);
  if (normalized) return `tel:${normalized}`;
  const digits = value.replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : "";
}

export function mapsHref(value: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(value)}`;
}

export function formatBoardNumber(value: string) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return value;
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(parsed);
}

export function normalizeBoardColumnValue(
  type: BoardColumnType,
  value: string,
  options?: { userId: string; columnId: string; rowId: string },
) {
  const text = value.trim();
  if (!text) return "";

  if (type === "text" || type === "address") return text;

  if (type === "number") {
    const parsed = Number(text.replace(/,/g, ""));
    if (!Number.isFinite(parsed)) throw new Error("Enter a valid number.");
    return String(parsed);
  }

  if (type === "date") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new Error("Enter a valid date.");
    return text;
  }

  if (type === "checkbox") {
    if (text === "true" || text === "1" || text === "on" || text === "yes") return "true";
    if (text === "false" || text === "0" || text === "off" || text === "no") return "";
    throw new Error("Checkbox values must be on or off.");
  }

  if (type === "link") return normalizeLinkValue(text);

  if (type === "phone") {
    const normalized = normalizePhone(text);
    return normalized ? displayPhone(normalized) : text;
  }

  if (type === "email") {
    if (!isValidEmail(text)) throw new Error("Enter a valid email address.");
    return normalizeEmail(text);
  }

  if (type === "file") {
    const file = parseBoardColumnFile(text);
    if (!file) throw new Error("Upload a file for this column.");
    if (
      options &&
      !isOwnedBoardColumnFilePath(file.path, options.userId, options.columnId, options.rowId)
    ) {
      throw new Error("That file does not belong to this cell.");
    }
    return serializeBoardColumnFile(file);
  }

  return text;
}
