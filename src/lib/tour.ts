export function tourEmbedUrl(raw: string | null | undefined) {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, "");
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }
  if (host === "youtube.com" || host === "m.youtube.com") {
    const id = url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).pop();
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = url.pathname.split("/").filter(Boolean).pop();
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }
  if (host === "my.matterport.com" || host.endsWith(".matterport.com")) {
    return url.toString();
  }
  return null;
}

export function mapEmbed(address: string) {
  const googleKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();
  if (googleKey) {
    return {
      src: `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(googleKey)}&q=${encodeURIComponent(address)}`,
      note: null as string | null,
    };
  }

  return {
    src: `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=15&output=embed`,
    note: "No Google Maps or Mapbox key is configured, so this map uses a keyless embed centered on the address.",
  };
}
