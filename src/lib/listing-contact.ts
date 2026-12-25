export const LISTING_AGENT_NAME = "Craig Collette";
export const LISTING_AGENT_BIO =
  "Local expert focused on accessible and ground-floor homes.";
export const LISTING_AGENT_BIO_LONG =
  "Craig Collette helps buyers and sellers across Utah County with Equity Real Estate – Prosper Group. The work centers on clear advice, accessible and ground-floor homes, and a steady process from first showing through closing.";

export function resolveAgentBio(bio?: string | null, fallback = LISTING_AGENT_BIO) {
  const text = bio?.trim();
  return text || fallback;
}

export function resolveAgentBioLong(bioLong?: string | null) {
  return resolveAgentBio(bioLong, LISTING_AGENT_BIO_LONG);
}
export const LISTING_BROKERAGE = "Equity Real Estate – Prosper Group";
export const LISTING_CALL_LABEL = "(801) 864-1655";
export const LISTING_CALL_TEL = "8018641655";

export const WEBSITE_LEAD_SOURCES = {
  listing_alerts: "Website — Get listing alerts",
  home_value: "Website — What's my home worth?",
} as const;

export type WebsiteLeadIntent = keyof typeof WEBSITE_LEAD_SOURCES;

export const PUBLIC_TESTIMONIALS = [
  {
    quote:
      "Craig kept every showing practical and pointed us toward homes that actually worked for daily living, including step-free entries.",
    name: "A buyer in Utah County",
    detail: "Home search",
  },
  {
    quote:
      "The listing plan was clear, the updates were on time, and we always knew the next step before we had to ask.",
    name: "A seller in Utah County",
    detail: "Home sale",
  },
  {
    quote:
      "Follow-up after closing was as careful as the work before it. Questions still get a real answer.",
    name: "A past client",
    detail: "After closing",
  },
] as const;
