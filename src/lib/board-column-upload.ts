import { createClient } from "@/lib/supabase/client";
import {
  assertBoardColumnFile,
  BOARD_COLUMN_FILE_BUCKET,
  boardColumnFileExtension,
  safeBoardColumnFileName,
} from "@/lib/board-column-files";

export async function uploadBoardColumnFileToStorage(
  columnId: string,
  rowId: string,
  file: File,
) {
  assertBoardColumnFile(file);
  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    throw new Error("You must be signed in.");
  }

  const extension = boardColumnFileExtension(file.name);
  const path = `${user.id}/${columnId}/${rowId}/${crypto.randomUUID()}${extension ? `.${extension}` : ""}`;
  const { error: uploadError } = await supabase.storage
    .from(BOARD_COLUMN_FILE_BUCKET)
    .upload(path, file, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });
  if (uploadError) throw new Error(uploadError.message);
  return { path, name: safeBoardColumnFileName(file.name) };
}

export async function removeUploadedBoardColumnFile(path: string) {
  if (!path) return;
  const supabase = createClient();
  await supabase.storage.from(BOARD_COLUMN_FILE_BUCKET).remove([path]);
}
