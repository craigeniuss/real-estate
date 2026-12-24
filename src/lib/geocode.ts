export type GeocodePrecision = "address" | "area";

export type GeocodeResult = {
  lat: number;
  lng: number;
  label: string;
  precision: GeocodePrecision;
  zoom: number;
};

const USER_AGENT = "INVESTable listing map (https://github.com/craigeniuss/real-estate)";
const FETCH_MS = 6000;

function parseAddress(address: string) {
  const cleaned = address
    .replace(/\s+#\s*[\w-]+/gi, " ")
    .replace(/\b(?:unit|apt|apartment|ste|suite)\.?\s*[\w-]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const parts = cleaned.split(",").map((part) => part.trim()).filter(Boolean);
  const street = parts[0] ?? cleaned;
  const city = parts[1] ?? "";
  const region = parts.slice(2).join(" ");
  const stateMatch = region.match(/\b([A-Z]{2})\b/);
  const zipMatch = region.match(/\b(\d{5})(?:-\d{4})?\b/);
  return {
    cleaned,
    street,
    city,
    state: stateMatch?.[1] ?? "",
    zip: zipMatch?.[1] ?? "",
  };
}

function finiteCoord(lat: number, lng: number) {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

async function fetchJson(url: string, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(FETCH_MS),
    headers: {
      Accept: "application/json",
      "User-Agent": USER_AGENT,
      ...(init?.headers ?? {}),
    },
    next: { revalidate: 60 * 60 * 24 },
  });
  if (!response.ok) return null;
  return response.json();
}

async function geocodeCensus(query: string): Promise<GeocodeResult | null> {
  const url = new URL("https://geocoding.geo.census.gov/geocoder/locations/onelineaddress");
  url.searchParams.set("address", query);
  url.searchParams.set("benchmark", "Public_AR_Current");
  url.searchParams.set("format", "json");
  const data = (await fetchJson(url.toString())) as {
    result?: { addressMatches?: Array<{ matchedAddress?: string; coordinates?: { x?: number; y?: number } }> };
  } | null;
  const match = data?.result?.addressMatches?.[0];
  const lng = Number(match?.coordinates?.x);
  const lat = Number(match?.coordinates?.y);
  if (!finiteCoord(lat, lng)) return null;
  return {
    lat,
    lng,
    label: match?.matchedAddress || query,
    precision: "address",
    zoom: 16,
  };
}

function textIncludes(haystack: string, needle: string) {
  if (!needle) return true;
  return haystack.toLowerCase().includes(needle.toLowerCase());
}

async function geocodeNominatim(parsed: ReturnType<typeof parseAddress>): Promise<GeocodeResult | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("countrycodes", "us");
  if (parsed.street) url.searchParams.set("street", parsed.street);
  if (parsed.city) url.searchParams.set("city", parsed.city);
  if (parsed.state) url.searchParams.set("state", parsed.state);
  if (parsed.zip) url.searchParams.set("postalcode", parsed.zip);
  const data = (await fetchJson(url.toString())) as Array<{
    lat?: string;
    lon?: string;
    display_name?: string;
    addresstype?: string;
    address?: { city?: string; town?: string; postcode?: string; road?: string };
  }> | null;
  const match = data?.[0];
  const lat = Number(match?.lat);
  const lng = Number(match?.lon);
  if (!match || !finiteCoord(lat, lng)) return null;
  const display = `${match.display_name ?? ""} ${match.address?.city ?? ""} ${match.address?.town ?? ""} ${match.address?.postcode ?? ""}`;
  const cityOk = textIncludes(display, parsed.city);
  const zipOk = !parsed.zip || textIncludes(display, parsed.zip);
  if (!cityOk || !zipOk) return null;
  const houseLevel = Boolean(match.address?.road) && match.addresstype !== "city" && match.addresstype !== "town";
  return {
    lat,
    lng,
    label: match.display_name || parsed.cleaned,
    precision: houseLevel && zipOk ? "address" : "area",
    zoom: houseLevel && zipOk ? 16 : 13,
  };
}

async function geocodeArea(parsed: ReturnType<typeof parseAddress>): Promise<GeocodeResult | null> {
  const query = [parsed.city, parsed.state, parsed.zip].filter(Boolean).join(", ");
  if (!query) return null;
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "us");
  url.searchParams.set("q", query);
  const data = (await fetchJson(url.toString())) as Array<{ lat?: string; lon?: string; display_name?: string }> | null;
  const match = data?.[0];
  const lat = Number(match?.lat);
  const lng = Number(match?.lon);
  if (!match || !finiteCoord(lat, lng)) return null;
  return {
    lat,
    lng,
    label: match.display_name || query,
    precision: "area",
    zoom: 12,
  };
}

function fallbackCenter(address: string): GeocodeResult {
  const utah = /\b(UT|Utah)\b/i.test(address);
  if (utah) {
    return {
      lat: 40.2338,
      lng: -111.6585,
      label: "Utah County, Utah",
      precision: "area",
      zoom: 10,
    };
  }
  return {
    lat: 39.5,
    lng: -98.35,
    label: "United States",
    precision: "area",
    zoom: 4,
  };
}

export async function geocodeListingAddress(address: string): Promise<GeocodeResult> {
  const parsed = parseAddress(address);
  const attempts = [
    () => geocodeCensus(parsed.cleaned),
    () => geocodeNominatim(parsed),
    () => geocodeArea(parsed),
  ];

  for (const attempt of attempts) {
    try {
      const result = await attempt();
      if (result) return result;
    } catch {
      // Keep going so a single geocoder outage cannot crash the listing page.
    }
  }

  return fallbackCenter(address);
}
