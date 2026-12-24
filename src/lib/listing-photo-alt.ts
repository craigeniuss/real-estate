export function listingPhotoAlt(
  photo: { caption: string | null },
  address: string,
  index: number,
) {
  const caption = photo.caption?.trim();
  if (caption) {
    return caption.toLowerCase().includes(address.toLowerCase())
      ? caption
      : `${caption} at ${address}`;
  }
  return `Photo ${index + 1} at ${address}`;
}
