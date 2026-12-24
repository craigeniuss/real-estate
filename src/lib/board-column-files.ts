export const BOARD_COLUMN_FILE_BUCKET = "board-column-files";
export const MAX_BOARD_COLUMN_FILE_BYTES = 8 * 1024 * 1024;

const FILE_PATH =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:\.[a-z0-9]+)?$/i;

export type BoardColumnFileValue = {
  path: string;
  name: string;
};

export function boardColumnFileExtension(fileName: string) {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  return /^[a-z0-9]+$/.test(extension) ? extension : "";
}

export function safeBoardColumnFileName(fileName: string) {
  const base = fileName.split(/[/\\]/).pop()?.trim() || "file";
  return base.slice(0, 120);
}

export function isOwnedBoardColumnFilePath(
  path: string,
  userId: string,
  columnId: string,
  rowId: string,
) {
  return FILE_PATH.test(path) && path.startsWith(`${userId}/${columnId}/${rowId}/`);
}

export function parseBoardColumnFile(value: string): BoardColumnFileValue | null {
  const text = value.trim();
  if (!text) return null;
  try {
    const parsed = JSON.parse(text) as { path?: unknown; name?: unknown };
    if (typeof parsed.path !== "string" || typeof parsed.name !== "string") return null;
    const path = parsed.path.trim();
    const name = safeBoardColumnFileName(parsed.name);
    if (!path || !name) return null;
    return { path, name };
  } catch {
    return null;
  }
}

export function serializeBoardColumnFile(file: BoardColumnFileValue) {
  return JSON.stringify({ path: file.path, name: safeBoardColumnFileName(file.name) });
}

export function assertBoardColumnFile(file: File) {
  if (file.size <= 0) throw new Error("Choose a file to upload.");
  if (file.size > MAX_BOARD_COLUMN_FILE_BYTES) {
    throw new Error("Files must be 8 MB or smaller.");
  }
}
