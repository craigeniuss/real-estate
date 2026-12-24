import { createClient } from "@/lib/supabase/client";
import {
  assertPropertyPhotoFile,
  PROPERTY_PHOTO_BUCKET,
  propertyPhotoExtension,
} from "@/lib/property-photo-files";

export async function uploadPropertyPhotosToStorage(
  propertyId: string,
  files: File[],
) {
  const supabase = createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    throw new Error("You must be signed in.");
  }

  const paths: string[] = [];
  try {
    for (const file of files) {
      assertPropertyPhotoFile(file);
      const path = `${user.id}/${propertyId}/${crypto.randomUUID()}.${propertyPhotoExtension(file.name)}`;
      const { error: uploadError } = await supabase.storage
        .from(PROPERTY_PHOTO_BUCKET)
        .upload(path, file, {
          contentType: file.type || "image/jpeg",
          upsert: false,
        });
      if (uploadError) throw new Error(uploadError.message);
      paths.push(path);
    }
  } catch (error) {
    if (paths.length > 0) {
      await supabase.storage.from(PROPERTY_PHOTO_BUCKET).remove(paths);
    }
    throw error;
  }

  return paths;
}

export async function removeUploadedPropertyPhotos(paths: string[]) {
  if (paths.length === 0) return;
  const supabase = createClient();
  await supabase.storage.from(PROPERTY_PHOTO_BUCKET).remove(paths);
}
