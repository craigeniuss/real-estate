export const CONTACT_STATUSES = [
  "Active Clients",
  "A",
  "B",
  "C",
  "D",
  "Past Clients",
  "SOI",
  "Not Right Now",
] as const;

export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export const CONTACT_TYPES = [
  "Lead",
  "Active Buyer",
  "Active Seller",
  "Past Client",
  "SOI",
  "Recruiting Prospect",
  "Brokerage Agent",
] as const;

export type ContactType = (typeof CONTACT_TYPES)[number];

export const CONTACT_TIERS = ["A", "B", "C"] as const;

export type ContactTier = (typeof CONTACT_TIERS)[number];

export const CONTACT_SOURCES = [
  "Website",
  "Referral",
  "Open House",
  "Sphere",
  "Social",
  "Other",
] as const;

export const PROPERTY_STAGES = [
  "lease",
  "hopeful",
  "coming soon",
  "active",
  "negotiation",
  "under contract",
  "closing",
  "sold",
  "cancelled",
] as const;

export type PropertyStage = (typeof PROPERTY_STAGES)[number];

export const STAGE_LABELS: Record<PropertyStage, string> = {
  lease: "Lease",
  hopeful: "Hopeful",
  "coming soon": "Coming soon",
  active: "Active",
  negotiation: "Negotiation",
  "under contract": "Under contract",
  closing: "Closing",
  sold: "Sold",
  cancelled: "Cancelled",
};

export const STATUS_STYLES: Record<ContactStatus, string> = {
  "Active Clients": "bg-primary text-primary-foreground border-primary",
  A: "bg-foreground text-background border-foreground",
  B: "bg-muted text-foreground border-foreground",
  C: "bg-card text-foreground border-foreground",
  D: "bg-muted text-foreground border-border",
  "Past Clients": "bg-card text-muted-foreground border-border",
  SOI: "bg-primary/15 text-foreground border-primary",
  "Not Right Now": "bg-muted text-foreground border-border",
};

