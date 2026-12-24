export const PROPERTY_PHOTO_BUCKET = "property-photos";
export const MAX_PROPERTY_PHOTO_BYTES = 8 * 1024 * 1024;

const PHOTO_PATH =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]+$/i;

export function propertyPhotoExtension(fileName: string) {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  return /^[a-z0-9]+$/.test(extension) ? extension : "jpg";
}

export function isOwnedPropertyPhotoPath(
  path: string,
  userId: string,
  propertyId: string,
) {
  return PHOTO_PATH.test(path) && path.startsWith(`${userId}/${propertyId}/`);
}

export function assertPropertyPhotoFile(file: File) {
  if (file.size > MAX_PROPERTY_PHOTO_BYTES) {
    throw new Error("Photos must be 8 MB or smaller.");
  }
  if (file.type && !file.type.startsWith("image/")) {
    throw new Error("Only image files can be uploaded.");
  }
}
