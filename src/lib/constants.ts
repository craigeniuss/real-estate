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
  "Active Clients": "bg-emerald-100 text-emerald-950 border-emerald-300",
  A: "bg-teal-100 text-teal-950 border-teal-300",
  B: "bg-sky-100 text-sky-950 border-sky-300",
  C: "bg-amber-100 text-amber-950 border-amber-300",
  D: "bg-stone-200 text-stone-900 border-stone-400",
  "Past Clients": "bg-slate-200 text-slate-900 border-slate-400",
  SOI: "bg-indigo-100 text-indigo-950 border-indigo-300",
  "Not Right Now": "bg-orange-100 text-orange-950 border-orange-300",
};

export const DEMO_COOKIE = "northline_demo";
