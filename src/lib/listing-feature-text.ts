export function listingFeatureLines(value: string | null | undefined) {
  return (value ?? "")
    .split(/\n+/)
    .map((line) => line.replace(/^[-*]\s*/, "").trim())
    .filter(Boolean);
}

export function hasListingFeatures(value: string | null | undefined) {
  return listingFeatureLines(value).length > 0;
}

export function splitNearbyItem(line: string) {
  const separator = line.indexOf(":");
  if (separator <= 0) {
    return { title: line, description: null as string | null };
  }
  const title = line.slice(0, separator).trim();
  const description = line.slice(separator + 1).trim();
  return {
    title: title || line,
    description: description || null,
  };
}
