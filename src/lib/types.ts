import type { ContactStatus, ContactTier, ContactType, PropertyStage } from "./constants";
import type { RecruitingStage } from "./recruiting";

export type { ContactStatus, ContactTier, ContactType, PropertyStage };

export type Profile = {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  brokerage: string | null;
  photo_url: string | null;
  logo_url: string | null;
  bio: string | null;
  bio_long: string | null;
  created_at: string;
  updated_at: string;
};

export type Group = {
  id: string;
  name: string;
  description: string | null;
  user_id: string;
};

export type Contact = {
  id: string;
  user_id: string;
  name: string;
  status: ContactStatus;
  last_touch: string | null;
  follow_up_date: string | null;
  phone: string | null;
  phone_2: string | null;
  email: string | null;
  email_2: string | null;
  notes: string | null;
  group_id: string | null;
  archived_at: string | null;
  types: ContactType[];
  source: string | null;
  birthday: string | null;
  home_anniversary: string | null;
  tier: ContactTier | null;
  created_at: string;
  updated_at: string;
};

export type Property = {
  id: string;
  user_id: string;
  address: string;
  slug: string;
  stage: PropertyStage;
  price: number | null;
  beds: number | null;
  baths: number | null;
  square_feet: number | null;
  notes: string | null;
  erts_bba_expiration: string | null;
  seller_disclosure_deadline: string | null;
  due_diligence_deadline: string | null;
  finance_deadline: string | null;
  appraisal_deadline: string | null;
  settlement_deadline: string | null;
  earnest_money: number | null;
  commissions: string | null;
  tour_url: string | null;
  property_type: string | null;
  year_built: number | null;
  lot_size: string | null;
  garage_spaces: number | null;
  hoa_fee: number | null;
  top_selling_features: string | null;
  accessibility_features: string | null;
  nearby_community: string | null;
  remarks: string | null;
  public_visible: boolean;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PropertyPhoto = {
  id: string;
  property_id: string;
  url: string;
  caption: string | null;
  order: number;
};

export type ContactNote = {
  id: string;
  contact_id: string;
  user_id: string;
  body: string;
  created_at: string;
};

export type ContactLink = {
  id: string;
  label: string;
};

export type ContactRelationship = {
  contact_id: string;
  name: string;
  relationship: string;
};

export type ContactBoardItem = Contact & {
  latest_note: string | null;
  latest_note_id: string | null;
  note_count: number;
  properties: ContactLink[];
  relationships: ContactRelationship[];
  tags: string[];
};

export type ContactTags = {
  ready: boolean;
  tagsByContact: Record<string, string[]>;
  names: string[];
};

export type ContactBoardExtras = {
  notesByContact: Record<string, { id: string; body: string; count: number }>;
  propertiesByContact: Record<string, ContactLink[]>;
  relationshipsByContact: Record<string, ContactRelationship[]>;
  linksReady: boolean;
};

export type BoardCustomColumn = {
  id: string;
  name: string;
  position: number;
  type: import("./board").BoardColumnType;
};

export type BoardCustomColumns = {
  ready: boolean;
  typesReady: boolean;
  columns: BoardCustomColumn[];
  values: Record<string, Record<string, string>>;
  fileUrls: Record<string, Record<string, string>>;
};

export type ContactInput = {
  name: string;
  status: ContactStatus;
  last_touch: string | null;
  follow_up_date: string | null;
  phone: string | null;
  phone_2: string | null;
  email: string | null;
  email_2: string | null;
  notes: string | null;
  group_id: string | null;
  types: ContactType[];
  source: string | null;
  birthday: string | null;
  home_anniversary: string | null;
  tier: ContactTier | null;
  tags: string[];
};

export type PropertyInput = {
  address: string;
  slug?: string;
  stage: PropertyStage;
  price: number | null;
  beds: number | null;
  baths: number | null;
  square_feet: number | null;
  notes: string | null;
  erts_bba_expiration: string | null;
  seller_disclosure_deadline: string | null;
  due_diligence_deadline: string | null;
  finance_deadline: string | null;
  appraisal_deadline: string | null;
  settlement_deadline: string | null;
  earnest_money: number | null;
  commissions: string | null;
  tour_url: string | null;
  property_type: string | null;
  year_built: number | null;
  lot_size: string | null;
  garage_spaces: number | null;
  hoa_fee: number | null;
  top_selling_features: string | null;
  accessibility_features: string | null;
  nearby_community: string | null;
  remarks: string | null;
  public_visible: boolean;
};

export type PublicListing = {
  property: Property;
  photos: PropertyPhoto[];
  agent: Pick<
    Profile,
    "name" | "phone" | "email" | "brokerage" | "photo_url" | "logo_url" | "bio" | "bio_long"
  >;
};

export type PublicSiteListing = {
  slug: string;
  address: string;
  price: number | null;
  beds: number | null;
  baths: number | null;
  square_feet: number | null;
  photo_url: string | null;
};

export type PublicSite = {
  agent: Pick<
    Profile,
    "name" | "phone" | "email" | "brokerage" | "photo_url" | "logo_url" | "bio" | "bio_long"
  >;
  homes_sold: number;
  sales_volume: number;
  listings: PublicSiteListing[];
};

export type Notification = {
  id: string;
  user_id: string;
  kind: string;
  title: string;
  body: string;
  href: string | null;
  read_at: string | null;
  created_at: string;
};

export type PageView = {
  id: string;
  property_id: string;
  user_id: string;
  viewed_at: string;
};

export type PublicLeadResult = {
  ok: boolean;
  message: string;
};

export type PublicRecruitingResult = {
  ok: boolean;
  message: string;
};

export type RecruitingProspect = {
  id: string;
  user_id: string;
  contact_id: string;
  stage: RecruitingStage;
  license_status: string | null;
  experience: string | null;
  source: string;
  created_at: string;
  updated_at: string;
  name: string;
  phone: string | null;
  email: string | null;
  contact_status: ContactStatus;
};

export type RecruitingEmailTemplate = {
  id: string;
  user_id: string;
  slug: string;
  name: string;
  subject: string;
  body: string;
  created_at: string;
  updated_at: string;
};

export type TransactionStage =
  | "under_contract"
  | "inspection"
  | "appraisal"
  | "clear_to_close"
  | "closed";

export type Transaction = {
  id: string;
  user_id: string;
  contact_id: string | null;
  property_id: string | null;
  title: string;
  stage: TransactionStage;
  notes: string | null;
  contract_date: string | null;
  earnest_money_due: string | null;
  inspection_deadline: string | null;
  appraisal_deadline: string | null;
  financing_deadline: string | null;
  closing_date: string | null;
  closed_at: string | null;
  home_anniversary: string | null;
  pending_contact_type: string | null;
  pending_home_anniversary: string | null;
  contact_fields_applied_at: string | null;
  created_at: string;
  updated_at: string;
};

export type TransactionChecklistItem = {
  id: string;
  transaction_id: string;
  user_id: string;
  stage: TransactionStage;
  label: string;
  due_date: string | null;
  completed_at: string | null;
  position: number;
  created_at: string;
};

export type TransactionNote = {
  id: string;
  transaction_id: string;
  user_id: string;
  body: string;
  created_at: string;
};

export type TransactionListItem = Transaction & {
  contact_name: string | null;
  property_address: string | null;
  missed_count: number;
  next_deadline: string | null;
};

export type TransactionDeadline = {
  id: string;
  transaction_id: string;
  href: string;
  title: string;
  label: string;
  date: string;
  overdue: boolean;
};
