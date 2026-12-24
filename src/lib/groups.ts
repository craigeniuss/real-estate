import type { Group } from "@/lib/types";

export const LETTER_GROUP_NAMES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export const DEFAULT_LETTER_GROUPS = ["A", "B", "C", "D"] as const;

export function normalizeLetterGroupName(value: string) {
  const name = value.trim().toUpperCase();
  return /^[A-Z]$/.test(name) ? name : null;
}

export function formatGroupLabel(name: string) {
  return normalizeLetterGroupName(name) ?? name;
}

export function nextLetterGroupName(existing: string[]) {
  const used = new Set(
    existing
      .map((name) => normalizeLetterGroupName(name))
      .filter((name): name is string => Boolean(name)),
  );
  return LETTER_GROUP_NAMES.find((letter) => !used.has(letter)) ?? null;
}

export function sortGroups(groups: Group[]) {
  return [...groups].sort((a, b) => {
    const aLetter = normalizeLetterGroupName(a.name);
    const bLetter = normalizeLetterGroupName(b.name);
    if (aLetter && bLetter) return aLetter.localeCompare(bLetter);
    if (aLetter) return -1;
    if (bLetter) return 1;
    return a.name.localeCompare(b.name);
  });
}
