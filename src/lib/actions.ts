"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  CONTACT_BOARD_FIELDS,
  CONTACT_RELATIONSHIPS,
  PROPERTY_BOARD_FIELDS,
  contactTagKey,
  isBoardColumnType,
  normalizeContactTag,
  isBoardKind,
  normalizeBoardColumnType,
  type BoardColumnType,
  type BoardKind,
  type ContactBoardField,
  type PropertyBoardField,
} from "@/lib/board";
import {
  BOARD_COLUMN_FILE_BUCKET,
  parseBoardColumnFile,
} from "@/lib/board-column-files";
import { normalizeBoardColumnValue } from "@/lib/board-column-values";
import { parseContactImportCsv } from "@/lib/contact-import";
import { CONTACT_STATUSES, PROPERTY_STAGES, type ContactTier } from "@/lib/constants";
import { isContactTier, normalizeContactTypes, parseTagList } from "@/lib/contact-crm";
import { DEFAULT_LETTER_GROUPS, normalizeLetterGroupName } from "@/lib/groups";
import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { ContactInput, ContactStatus, PropertyInput, PropertyStage } from "@/lib/types";
import { displayPhone, normalizePhone } from "@/lib/phone";
import {
  isOwnedPropertyPhotoPath,
  PROPERTY_PHOTO_BUCKET,
} from "@/lib/property-photo-files";
import { slugify } from "@/lib/utils";

function formatStoredPhone(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const normalized = normalizePhone(text);
  return normalized ? displayPhone(normalized) : text;
}

function emptyToNull(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  return text ? text : null;
}

function numberOrNull(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

function readContact(formData: FormData): ContactInput {
  const status = String(formData.get("status") ?? "A") as ContactStatus;
  if (!CONTACT_STATUSES.includes(status)) {
    throw new Error("Invalid contact status.");
  }
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Name is required.");
  return {
    name,
    status,
    last_touch: emptyToNull(formData.get("last_touch")),
    follow_up_date: emptyToNull(formData.get("follow_up_date")),
    phone: emptyToNull(formData.get("phone")),
    phone_2: emptyToNull(formData.get("phone_2")),
    email: emptyToNull(formData.get("email")),
    email_2: emptyToNull(formData.get("email_2")),
    notes: emptyToNull(formData.get("notes")),
    group_id: emptyToNull(formData.get("group_id")),
    types: normalizeContactTypes(formData.getAll("types").map((value) => String(value))),
    source: emptyToNull(formData.get("source")),
    birthday: emptyToNull(formData.get("birthday")),
    home_anniversary: emptyToNull(formData.get("home_anniversary")),
    tier: readTier(formData.get("tier")),
    tags: parseTagList(String(formData.get("tags") ?? "")),
  };
}

function readTier(value: FormDataEntryValue | null): ContactTier | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  if (!isContactTier(text)) throw new Error("Tier must be A, B, or C.");
  return text;
}

function crmFieldsFromInput(input: ContactInput, ready: boolean) {
  const { notes, tags, ...fields } = input;
  void notes;
  void tags;
  if (!ready) {
    const { types, source, birthday, home_anniversary, tier, ...rest } = fields;
    void types;
    void source;
    void birthday;
    void home_anniversary;
    void tier;
    return rest;
  }
  return fields;
}

async function crmColumnsReady(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { error } = await supabase.from("contacts").select("types").limit(1);
  if (!error) return true;
  const message = error.message ?? "";
  return !(
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /column .* does not exist|could not find the .* column/i.test(message)
  );
}

function revalidateCrm(contactId?: string) {
  revalidatePath("/contacts");
  revalidatePath("/groups");
  revalidatePath("/dashboard");
  if (contactId) revalidatePath(`/contacts/${contactId}`);
}

function todayDate() {
  return new Date().toISOString().slice(0, 10);
}

async function ownedContact(
  supabase: Awaited<ReturnType<typeof createClient>>,
  contactId: string,
  userId: string,
) {
  const { data: contact } = await supabase
    .from("contacts")
    .select("id, last_touch")
    .eq("id", contactId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!contact) throw new Error("Contact not found.");
  return contact;
}

async function markContactTouched(
  supabase: Awaited<ReturnType<typeof createClient>>,
  contactId: string,
  userId: string,
) {
  const { error } = await supabase
    .from("contacts")
    .update({ last_touch: todayDate(), updated_at: new Date().toISOString() })
    .eq("id", contactId)
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
}

function readProperty(formData: FormData): PropertyInput {
  const stage = String(formData.get("stage") ?? "hopeful") as PropertyStage;
  if (!PROPERTY_STAGES.includes(stage)) {
    throw new Error("Invalid property stage.");
  }
  const address = String(formData.get("address") ?? "").trim();
  if (!address) throw new Error("Address is required.");
  const slugInput = String(formData.get("slug") ?? "").trim();
  return {
    address,
    slug: slugify(slugInput || address),
    stage,
    price: numberOrNull(formData.get("price")),
    beds: numberOrNull(formData.get("beds")),
    baths: numberOrNull(formData.get("baths")),
    square_feet: numberOrNull(formData.get("square_feet")),
    notes: emptyToNull(formData.get("notes")),
    erts_bba_expiration: emptyToNull(formData.get("erts_bba_expiration")),
    seller_disclosure_deadline: emptyToNull(formData.get("seller_disclosure_deadline")),
    due_diligence_deadline: emptyToNull(formData.get("due_diligence_deadline")),
    finance_deadline: emptyToNull(formData.get("finance_deadline")),
    appraisal_deadline: emptyToNull(formData.get("appraisal_deadline")),
    settlement_deadline: emptyToNull(formData.get("settlement_deadline")),
    earnest_money: numberOrNull(formData.get("earnest_money")),
    commissions: emptyToNull(formData.get("commissions")),
    tour_url: emptyToNull(formData.get("tour_url")),
    property_type: emptyToNull(formData.get("property_type")),
    year_built: numberOrNull(formData.get("year_built")),
    lot_size: emptyToNull(formData.get("lot_size")),
    garage_spaces: numberOrNull(formData.get("garage_spaces")),
    hoa_fee: numberOrNull(formData.get("hoa_fee")),
    top_selling_features: emptyToNull(formData.get("top_selling_features")),
    accessibility_features: emptyToNull(formData.get("accessibility_features")),
    nearby_community: emptyToNull(formData.get("nearby_community")),
    remarks: emptyToNull(formData.get("remarks")),
    public_visible: formData.get("public_visible") === "on",
  };
}

export async function saveProfile(formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const existingResult = await supabase
    .from("profiles")
    .select("photo_url, logo_url, bio, bio_long")
    .eq("id", user.id)
    .maybeSingle();
  let photoUrl = existingResult.data?.photo_url ?? null;
  let logoUrl = existingResult.data?.logo_url ?? null;
  let bio = existingResult.data?.bio ?? null;
  let bioLong = existingResult.data?.bio_long ?? null;
  const bioReady = !existingResult.error;
  if (existingResult.error) {
    const fallback = await supabase
      .from("profiles")
      .select("photo_url, logo_url")
      .eq("id", user.id)
      .maybeSingle();
    photoUrl = fallback.data?.photo_url ?? null;
    logoUrl = fallback.data?.logo_url ?? null;
    bio = null;
    bioLong = null;
  }
  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    name: emptyToNull(formData.get("name")),
    phone: formatStoredPhone(formData.get("phone")),
    email: emptyToNull(formData.get("email")),
    brokerage: emptyToNull(formData.get("brokerage")),
    photo_url: photoUrl,
    logo_url: logoUrl,
    ...(bioReady ? { bio, bio_long: bioLong } : {}),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
  revalidatePath("/dashboard");
  revalidatePath("/");
  revalidatePath("/p", "layout");
  redirect("/settings?saved=1");
}

export async function saveAgentBio(formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("profiles")
    .select("photo_url, logo_url, name, phone, email, brokerage")
    .eq("id", user.id)
    .maybeSingle();
  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    name: existing?.name ?? null,
    phone: existing?.phone ?? null,
    email: existing?.email ?? null,
    brokerage: existing?.brokerage ?? null,
    photo_url: existing?.photo_url ?? null,
    logo_url: existing?.logo_url ?? null,
    bio: emptyToNull(formData.get("bio")),
    bio_long: emptyToNull(formData.get("bio_long")),
    updated_at: new Date().toISOString(),
  });
  if (error) {
    if (/bio|schema cache|could not find/i.test(error.message)) {
      throw new Error("Run the agent bio SQL migration before saving the public-site bio.");
    }
    throw new Error(error.message);
  }
  revalidatePath("/settings");
  revalidatePath("/");
  revalidatePath("/p", "layout");
  redirect("/settings?saved=1");
}

export async function uploadProfilePhoto(formData: FormData) {
  const user = await requireUser();
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Choose a photo to upload.");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Photos must be 8 MB or smaller.");
  }
  const supabase = await createClient();
  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${user.id}/profile/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from(PROPERTY_PHOTO_BUCKET)
    .upload(path, file, { contentType: file.type || "image/jpeg", upsert: false });
  if (uploadError) throw new Error(uploadError.message);
  const { data: publicUrl } = supabase.storage.from(PROPERTY_PHOTO_BUCKET).getPublicUrl(path);
  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    photo_url: publicUrl.publicUrl,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
  revalidatePath("/");
  revalidatePath("/p", "layout");
}

export async function uploadBrokerageLogo(formData: FormData) {
  const user = await requireUser();
  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Choose a logo to upload.");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Logos must be 8 MB or smaller.");
  }
  const supabase = await createClient();
  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${user.id}/profile/logo-${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from(PROPERTY_PHOTO_BUCKET)
    .upload(path, file, { contentType: file.type || "image/jpeg", upsert: false });
  if (uploadError) throw new Error(uploadError.message);
  const { data: publicUrl } = supabase.storage.from(PROPERTY_PHOTO_BUCKET).getPublicUrl(path);
  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    logo_url: publicUrl.publicUrl,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
  revalidatePath("/");
  revalidatePath("/p", "layout");
}

export async function markNotificationsRead() {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
  revalidatePath("/notifications");
}

async function ownedLetterGroupName(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  rawName: string,
  excludeId?: string,
) {
  const name = normalizeLetterGroupName(rawName);
  if (!name) throw new Error("Letter groups use a single letter, such as A, B, C, or D.");
  let query = supabase.from("groups").select("id").eq("user_id", userId).eq("name", name);
  if (excludeId) query = query.neq("id", excludeId);
  const { data } = await query.maybeSingle();
  if (data) throw new Error(`Letter group ${name} already exists.`);
  return name;
}

export async function createGroup(formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const name = await ownedLetterGroupName(supabase, user.id, String(formData.get("name") ?? ""));
  const { error } = await supabase.from("groups").insert({
    name,
    description: emptyToNull(formData.get("description")),
    user_id: user.id,
  });
  if (error) throw new Error(error.message);
  revalidateCrm();
}

export async function createDefaultLetterGroups() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error: listError } = await supabase
    .from("groups")
    .select("name")
    .eq("user_id", user.id);
  if (listError) throw new Error(listError.message);
  const existing = new Set(
    (data ?? [])
      .map((group) => normalizeLetterGroupName(group.name))
      .filter((name): name is string => Boolean(name)),
  );
  const missing = DEFAULT_LETTER_GROUPS.filter((letter) => !existing.has(letter)).map((letter) => ({
    name: letter,
    description: `Letter group ${letter}`,
    user_id: user.id,
  }));
  if (missing.length > 0) {
    const { error } = await supabase.from("groups").insert(missing);
    if (error) throw new Error(error.message);
  }
  revalidateCrm();
}

export async function renameGroup(id: string, formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const name = await ownedLetterGroupName(
    supabase,
    user.id,
    String(formData.get("name") ?? ""),
    id,
  );
  const { error } = await supabase
    .from("groups")
    .update({
      name,
      description: emptyToNull(formData.get("description")),
    })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateCrm();
}

export async function deleteGroup(id: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("groups")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateCrm();
}

export async function createContact(formData: FormData) {
  const user = await requireUser();
  const input = readContact(formData);
  const supabase = await createClient();
  const ready = await crmColumnsReady(supabase);
  const { data, error } = await supabase
    .from("contacts")
    .insert({
      ...crmFieldsFromInput(input, ready),
      user_id: user.id,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  if (input.notes) {
    const { error: noteError } = await supabase.from("contact_notes").insert({
      contact_id: data.id,
      user_id: user.id,
      body: input.notes,
    });
    if (noteError) throw new Error(noteError.message);
  }
  if (input.tags.length > 0) {
    await setContactTags(data.id, input.tags, { touch: false });
  }
  revalidateCrm(data.id);
  redirect(`/contacts/${data.id}`);
}

export async function updateContact(id: string, formData: FormData) {
  const user = await requireUser();
  const input = readContact(formData);
  const supabase = await createClient();
  const existing = await ownedContact(supabase, id, user.id);
  const { notes, tags, ...fields } = input;
  void notes;
  const lastTouchChanged = (fields.last_touch ?? null) !== ((existing.last_touch as string | null) ?? null);
  const ready = await crmColumnsReady(supabase);
  const { error } = await supabase
    .from("contacts")
    .update({
      ...crmFieldsFromInput({ ...fields, notes: input.notes, tags }, ready),
      last_touch: lastTouchChanged ? fields.last_touch : todayDate(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  await setContactTags(id, tags, { touch: false });
  revalidateCrm(id);
  redirect(`/contacts/${id}?saved=1`);
}

export async function updateContactStatus(id: string, formData: FormData) {
  const user = await requireUser();
  const status = String(formData.get("status") ?? "") as ContactStatus;
  if (!CONTACT_STATUSES.includes(status)) throw new Error("Invalid contact status.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("contacts")
    .update({ status, last_touch: todayDate(), updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateCrm(id);
}

export async function markLastTouchToday(id: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("contacts")
    .update({
      last_touch: new Date().toISOString().slice(0, 10),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateCrm(id);
}

export async function setFollowUpDate(id: string, formData: FormData) {
  const user = await requireUser();
  const followUp = emptyToNull(formData.get("follow_up_date"));
  const supabase = await createClient();
  const { error } = await supabase
    .from("contacts")
    .update({
      follow_up_date: followUp,
      last_touch: todayDate(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateCrm(id);
}

export async function addContactNote(contactId: string, formData: FormData) {
  const user = await requireUser();
  const body = String(formData.get("body") ?? "").trim();
  if (!body) throw new Error("Note cannot be empty.");
  const supabase = await createClient();
  await ownedContact(supabase, contactId, user.id);
  const { error } = await supabase.from("contact_notes").insert({
    contact_id: contactId,
    user_id: user.id,
    body,
  });
  if (error) throw new Error(error.message);
  const { error: noteFieldError } = await supabase
    .from("contacts")
    .update({ notes: body, last_touch: todayDate(), updated_at: new Date().toISOString() })
    .eq("id", contactId)
    .eq("user_id", user.id);
  if (noteFieldError) throw new Error(noteFieldError.message);
  revalidateCrm(contactId);
}

export async function archiveContact(id: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("contacts")
    .update({ archived_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateCrm(id);
  redirect("/contacts");
}

export async function restoreContact(id: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("contacts")
    .update({ archived_at: null, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateCrm(id);
  redirect(`/contacts/${id}`);
}

async function uniquePropertySlug(
  supabase: Awaited<ReturnType<typeof createClient>>,
  desired: string,
  excludeId?: string,
) {
  const base = slugify(desired) || "property";
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
    let query = supabase.from("properties").select("id").eq("slug", candidate);
    if (excludeId) query = query.neq("id", excludeId);
    const { data } = await query.maybeSingle();
    if (!data) return candidate;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

function revalidateProperty(propertyId: string, slug?: string | null, previousSlug?: string | null) {
  revalidatePath("/properties");
  revalidatePath(`/properties/${propertyId}`);
  revalidatePath("/dashboard");
  if (slug) revalidatePath(`/p/${slug}`);
  if (previousSlug && previousSlug !== slug) revalidatePath(`/p/${previousSlug}`);
}

export async function createProperty(formData: FormData) {
  const user = await requireUser();
  const input = readProperty(formData);
  const supabase = await createClient();
  const slug = await uniquePropertySlug(supabase, input.slug || input.address);
  const { data, error } = await supabase
    .from("properties")
    .insert({
      ...input,
      slug,
      user_id: user.id,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  revalidateProperty(data.id, slug);
  redirect(`/properties/${data.id}`);
}

export async function updateProperty(id: string, formData: FormData) {
  const user = await requireUser();
  const input = readProperty(formData);
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("properties")
    .select("slug")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!existing) throw new Error("Property not found.");
  const slug = await uniquePropertySlug(supabase, input.slug || input.address, id);
  const { error } = await supabase
    .from("properties")
    .update({ ...input, slug, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateProperty(id, slug, existing.slug);
  redirect(`/properties/${id}?saved=1`);
}

export async function archiveProperty(id: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("properties")
    .select("slug")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  const { error } = await supabase
    .from("properties")
    .update({ archived_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateProperty(id, existing?.slug);
  redirect("/properties");
}

export async function restoreProperty(id: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("properties")
    .select("slug")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  const { error } = await supabase
    .from("properties")
    .update({ archived_at: null, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateProperty(id, existing?.slug);
  redirect(`/properties/${id}`);
}

async function ownedProperty(
  supabase: Awaited<ReturnType<typeof createClient>>,
  propertyId: string,
  userId: string,
) {
  const { data: property } = await supabase
    .from("properties")
    .select("id, slug")
    .eq("id", propertyId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!property) throw new Error("Property not found.");
  return property;
}

async function orderedPhotos(
  supabase: Awaited<ReturnType<typeof createClient>>,
  propertyId: string,
) {
  const { data, error } = await supabase
    .from("property_photos")
    .select("id, order")
    .eq("property_id", propertyId)
    .order("order");
  if (error) throw new Error(error.message);
  return data ?? [];
}

async function writePhotoOrder(
  supabase: Awaited<ReturnType<typeof createClient>>,
  propertyId: string,
  photoIds: string[],
) {
  for (const [index, photoId] of photoIds.entries()) {
    const { error } = await supabase
      .from("property_photos")
      .update({ order: index })
      .eq("id", photoId)
      .eq("property_id", propertyId);
    if (error) throw new Error(error.message);
  }
}

export async function recordPropertyPhotos(propertyId: string, paths: string[]) {
  const user = await requireUser();
  if (paths.length === 0) {
    throw new Error("Choose at least one photo to upload.");
  }

  const supabase = await createClient();
  const property = await ownedProperty(supabase, propertyId, user.id);
  const existing = await orderedPhotos(supabase, propertyId);
  let nextOrder = existing.length;

  for (const path of paths) {
    if (!isOwnedPropertyPhotoPath(path, user.id, propertyId)) {
      throw new Error("Photo path is invalid.");
    }
    const { error: storedError } = await supabase.storage
      .from(PROPERTY_PHOTO_BUCKET)
      .createSignedUrl(path, 30);
    if (storedError) {
      throw new Error("Uploaded photo was not found in storage.");
    }
    const { data: publicUrl } = supabase.storage
      .from(PROPERTY_PHOTO_BUCKET)
      .getPublicUrl(path);
    const { error } = await supabase.from("property_photos").insert({
      property_id: propertyId,
      url: publicUrl.publicUrl,
      caption: null,
      order: nextOrder,
    });
    if (error) throw new Error(error.message);
    nextOrder += 1;
  }

  revalidateProperty(propertyId, property.slug);
}

export async function updatePropertyPhotoCaption(
  propertyId: string,
  photoId: string,
  formData: FormData,
) {
  const user = await requireUser();
  const supabase = await createClient();
  const property = await ownedProperty(supabase, propertyId, user.id);
  const { error } = await supabase
    .from("property_photos")
    .update({ caption: emptyToNull(formData.get("caption")) })
    .eq("id", photoId)
    .eq("property_id", propertyId);
  if (error) throw new Error(error.message);
  revalidateProperty(propertyId, property.slug);
}

export async function movePropertyPhoto(
  propertyId: string,
  photoId: string,
  direction: "up" | "down",
) {
  const user = await requireUser();
  const supabase = await createClient();
  const property = await ownedProperty(supabase, propertyId, user.id);
  const photos = await orderedPhotos(supabase, propertyId);
  const index = photos.findIndex((photo) => photo.id === photoId);
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swapWith < 0 || swapWith >= photos.length) return;
  const ids = photos.map((photo) => photo.id);
  [ids[index], ids[swapWith]] = [ids[swapWith], ids[index]];
  await writePhotoOrder(supabase, propertyId, ids);
  revalidateProperty(propertyId, property.slug);
}

export async function makePropertyPhotoHero(propertyId: string, photoId: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const property = await ownedProperty(supabase, propertyId, user.id);
  const photos = await orderedPhotos(supabase, propertyId);
  const ids = photos.map((photo) => photo.id);
  if (!ids.includes(photoId)) throw new Error("Photo not found.");
  await writePhotoOrder(
    supabase,
    propertyId,
    [photoId, ...ids.filter((id) => id !== photoId)],
  );
  revalidateProperty(propertyId, property.slug);
}

export async function deletePropertyPhoto(propertyId: string, photoId: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const property = await ownedProperty(supabase, propertyId, user.id);
  const { data: photo } = await supabase
    .from("property_photos")
    .select("id, url, property_id")
    .eq("id", photoId)
    .eq("property_id", propertyId)
    .maybeSingle();
  if (!photo) throw new Error("Photo not found.");
  const marker = "/property-photos/";
  const index = photo.url.indexOf(marker);
  if (index >= 0) {
    const path = decodeURIComponent(photo.url.slice(index + marker.length));
    await supabase.storage.from(PROPERTY_PHOTO_BUCKET).remove([path]);
  }
  const { error } = await supabase.from("property_photos").delete().eq("id", photoId);
  if (error) throw new Error(error.message);
  const remaining = await orderedPhotos(supabase, propertyId);
  await writePhotoOrder(
    supabase,
    propertyId,
    remaining.map((item) => item.id),
  );
  revalidateProperty(propertyId, property.slug);
}

function parseBoardNumber(value: string) {
  const text = value.trim();
  if (!text) return null;
  const parsed = Number(text);
  if (!Number.isFinite(parsed)) throw new Error("Enter a valid number.");
  return parsed;
}

function parseBoardDate(value: string) {
  const text = value.trim();
  if (!text) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new Error("Enter a valid date.");
  return text;
}

export async function updateContactField(
  id: string,
  field: ContactBoardField,
  value: string,
) {
  const user = await requireUser();
  if (!CONTACT_BOARD_FIELDS.includes(field)) throw new Error("That field cannot be edited here.");
  const supabase = await createClient();
  const patch: Record<string, string | null> = { updated_at: new Date().toISOString() };
  if (field !== "last_touch") {
    patch.last_touch = todayDate();
  }

  if (field === "name") {
    const name = value.trim();
    if (!name) throw new Error("Name is required.");
    patch.name = name;
  } else if (field === "status") {
    if (!CONTACT_STATUSES.includes(value as ContactStatus)) throw new Error("Invalid contact status.");
    patch.status = value;
  } else if (field === "phone" || field === "phone_2") {
    patch[field] = formatStoredPhone(value);
  } else if (field === "email" || field === "email_2") {
    patch[field] = value.trim() ? value.trim() : null;
  } else if (
    field === "last_touch" ||
    field === "follow_up_date" ||
    field === "birthday" ||
    field === "home_anniversary"
  ) {
    patch[field] = parseBoardDate(value);
  } else if (field === "source") {
    const source = value.trim();
    if (source.length > 80) throw new Error("Source is too long.");
    patch.source = source ? source : null;
  } else if (field === "tier") {
    const tier = value.trim();
    if (tier && !isContactTier(tier)) throw new Error("Tier must be A, B, or C.");
    patch.tier = tier ? tier : null;
  } else if (field === "group_id") {
    const groupId = value.trim() ? value.trim() : null;
    if (groupId) {
      const { data: group } = await supabase
        .from("groups")
        .select("id")
        .eq("id", groupId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (!group) throw new Error("Letter group not found.");
    }
    patch.group_id = groupId;
  }

  const { error } = await supabase
    .from("contacts")
    .update(patch)
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateCrm(id);
}

function formatImportedPhone(value: string) {
  const text = value.trim();
  if (!text) return null;
  const normalized = normalizePhone(text);
  return normalized ? displayPhone(normalized) : text;
}

export async function importContactsFromCsv(csvText: string) {
  const user = await requireUser();
  const preview = parseContactImportCsv(csvText);
  const supabase = await createClient();
  const { data: groups, error: groupError } = await supabase
    .from("groups")
    .select("id, name")
    .eq("user_id", user.id);
  if (groupError) throw new Error(groupError.message);
  const groupIdByLetter = new Map(
    (groups ?? [])
      .map((group) => {
        const letter = normalizeLetterGroupName(group.name);
        return letter ? ([letter, group.id] as const) : null;
      })
      .filter((entry): entry is readonly [string, string] => Boolean(entry)),
  );

  let imported = 0;
  let skipped = 0;
  for (const row of preview.rows) {
    if (row.skip) {
      skipped += 1;
      continue;
    }
    const groupId = row.letterGroup ? (groupIdByLetter.get(row.letterGroup) ?? null) : null;
    const { data, error } = await supabase
      .from("contacts")
      .insert({
        name: row.name,
        status: row.status,
        last_touch: todayDate(),
        follow_up_date: row.followUpDate || null,
        phone: formatImportedPhone(row.phone),
        phone_2: null,
        email: row.email || null,
        email_2: null,
        notes: row.notes || null,
        group_id: groupId,
        user_id: user.id,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    if (row.notes) {
      const { error: noteError } = await supabase.from("contact_notes").insert({
        contact_id: data.id,
        user_id: user.id,
        body: row.notes,
      });
      if (noteError) throw new Error(noteError.message);
    }
    imported += 1;
  }

  revalidateCrm();
  return { imported, skipped };
}

export async function createContactOnBoard(input: { name: string; status?: ContactStatus | null }) {
  const user = await requireUser();
  const name = input.name.trim();
  if (!name) throw new Error("Name is required.");
  const status = input.status && CONTACT_STATUSES.includes(input.status) ? input.status : "A";
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .insert({
      name,
      status,
      last_touch: todayDate(),
      follow_up_date: null,
      phone: null,
      phone_2: null,
      email: null,
      email_2: null,
      notes: null,
      group_id: null,
      user_id: user.id,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  revalidateCrm(data.id);
  return { id: data.id as string };
}

export async function updateContactBoardNote(contactId: string, body: string) {
  const user = await requireUser();
  const supabase = await createClient();
  await ownedContact(supabase, contactId, user.id);
  const text = body.trim();
  const { data: latest } = await supabase
    .from("contact_notes")
    .select("id")
    .eq("contact_id", contactId)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!text) {
    if (latest) {
      const { error } = await supabase
        .from("contact_notes")
        .delete()
        .eq("id", latest.id)
        .eq("user_id", user.id);
      if (error) throw new Error(error.message);
    }
  } else if (latest) {
    const { error } = await supabase
      .from("contact_notes")
      .update({ body: text })
      .eq("id", latest.id)
      .eq("user_id", user.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from("contact_notes").insert({
      contact_id: contactId,
      user_id: user.id,
      body: text,
    });
    if (error) throw new Error(error.message);
  }

  const { data: remaining } = await supabase
    .from("contact_notes")
    .select("body")
    .eq("contact_id", contactId)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error: contactError } = await supabase
    .from("contacts")
    .update({
      notes: remaining?.body ?? (text || null),
      last_touch: todayDate(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", contactId)
    .eq("user_id", user.id);
  if (contactError) throw new Error(contactError.message);
  revalidateCrm(contactId);
}

async function ownedPropertyId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  propertyId: string,
  userId: string,
) {
  const { data: property } = await supabase
    .from("properties")
    .select("id")
    .eq("id", propertyId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!property) throw new Error("Property not found.");
  return property.id as string;
}

export async function setContactProperties(contactId: string, propertyIds: string[]) {
  const user = await requireUser();
  const supabase = await createClient();
  await ownedContact(supabase, contactId, user.id);
  const uniqueIds = [...new Set(propertyIds.filter(Boolean))];
  for (const propertyId of uniqueIds) {
    await ownedPropertyId(supabase, propertyId, user.id);
  }
  const { error: deleteError } = await supabase
    .from("contact_properties")
    .delete()
    .eq("contact_id", contactId)
    .eq("user_id", user.id);
  if (deleteError) throw new Error(deleteError.message);
  if (uniqueIds.length > 0) {
    const { error } = await supabase.from("contact_properties").insert(
      uniqueIds.map((propertyId) => ({
        contact_id: contactId,
        property_id: propertyId,
        user_id: user.id,
      })),
    );
    if (error) throw new Error(error.message);
  }
  await markContactTouched(supabase, contactId, user.id);
  revalidateCrm(contactId);
  for (const propertyId of uniqueIds) {
    revalidatePath(`/properties/${propertyId}`);
  }
}

export async function setContactRelationships(
  contactId: string,
  related: { contactId: string; relationship?: string }[],
) {
  const user = await requireUser();
  const supabase = await createClient();
  await ownedContact(supabase, contactId, user.id);
  const unique = new Map<string, string>();
  for (const item of related) {
    const relatedId = item.contactId.trim();
    if (!relatedId || relatedId === contactId) continue;
    await ownedContact(supabase, relatedId, user.id);
    const label = (item.relationship ?? "Related").trim() || "Related";
    if (!(CONTACT_RELATIONSHIPS as readonly string[]).includes(label)) {
      throw new Error("Choose a relationship from the list.");
    }
    unique.set(relatedId, label);
  }

  const { data: existing, error: existingError } = await supabase
    .from("contact_relationships")
    .select("related_contact_id")
    .eq("contact_id", contactId)
    .eq("user_id", user.id);
  if (existingError) throw new Error(existingError.message);
  const previousIds = (existing ?? []).map((row) => row.related_contact_id as string);

  const { error: deleteForward } = await supabase
    .from("contact_relationships")
    .delete()
    .eq("contact_id", contactId)
    .eq("user_id", user.id);
  if (deleteForward) throw new Error(deleteForward.message);
  if (previousIds.length > 0) {
    const { error: deleteReverse } = await supabase
      .from("contact_relationships")
      .delete()
      .eq("related_contact_id", contactId)
      .eq("user_id", user.id)
      .in("contact_id", previousIds);
    if (deleteReverse) throw new Error(deleteReverse.message);
  }

  const rows = [...unique.entries()].flatMap(([relatedId, relationship]) => [
    {
      contact_id: contactId,
      related_contact_id: relatedId,
      user_id: user.id,
      relationship,
    },
    {
      contact_id: relatedId,
      related_contact_id: contactId,
      user_id: user.id,
      relationship,
    },
  ]);
  if (rows.length > 0) {
    const { error } = await supabase.from("contact_relationships").insert(rows);
    if (error) throw new Error(error.message);
  }
  await markContactTouched(supabase, contactId, user.id);
  for (const relatedId of unique.keys()) {
    await markContactTouched(supabase, relatedId, user.id);
    revalidateCrm(relatedId);
  }
  revalidateCrm(contactId);
}

function isMissingRelation(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /does not exist|schema cache|could not find the table/i.test(message)
  );
}

export async function setContactTypes(contactId: string, types: string[]) {
  const user = await requireUser();
  const next = normalizeContactTypes(types);
  const supabase = await createClient();
  await ownedContact(supabase, contactId, user.id);
  const { error } = await supabase
    .from("contacts")
    .update({
      types: next,
      last_touch: todayDate(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", contactId)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateCrm(contactId);
}

export async function setContactTags(
  contactId: string,
  tags: string[],
  options?: { touch?: boolean },
) {
  const user = await requireUser();
  const supabase = await createClient();
  await ownedContact(supabase, contactId, user.id);

  const unique = new Map<string, string>();
  for (const raw of tags) {
    const name = normalizeContactTag(raw);
    if (!name) continue;
    if (name.length > 40) throw new Error("Tags must be 40 characters or fewer.");
    unique.set(contactTagKey(name), name);
  }

  const { error: deleteError } = await supabase
    .from("contact_tags")
    .delete()
    .eq("contact_id", contactId)
    .eq("user_id", user.id);
  if (deleteError) {
    if (isMissingRelation(deleteError)) {
      throw new Error("Tags need the new contact tag table. Run the SQL from this change, then refresh.");
    }
    throw new Error(deleteError.message);
  }

  if (unique.size > 0) {
    const { error } = await supabase.from("contact_tags").insert(
      [...unique.values()].map((name) => ({
        contact_id: contactId,
        user_id: user.id,
        name,
      })),
    );
    if (error) throw new Error(error.message);
  }

  if (options?.touch !== false) {
    await markContactTouched(supabase, contactId, user.id);
  }
  revalidateCrm(contactId);
}

export async function updatePropertyField(
  id: string,
  field: PropertyBoardField,
  value: string,
) {
  const user = await requireUser();
  if (!PROPERTY_BOARD_FIELDS.includes(field)) throw new Error("That field cannot be edited here.");
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("properties")
    .select("slug, address")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!existing) throw new Error("Property not found.");

  const patch: Record<string, string | number | boolean | null> = {
    updated_at: new Date().toISOString(),
  };
  let nextSlug = existing.slug as string;

  if (field === "address") {
    const address = value.trim();
    if (!address) throw new Error("Address is required.");
    patch.address = address;
    nextSlug = await uniquePropertySlug(supabase, address, id);
    patch.slug = nextSlug;
  } else if (field === "stage") {
    if (!PROPERTY_STAGES.includes(value as PropertyStage)) throw new Error("Invalid property stage.");
    patch.stage = value;
  } else if (
    field === "price" ||
    field === "beds" ||
    field === "baths" ||
    field === "square_feet"
  ) {
    patch[field] = parseBoardNumber(value);
  } else if (field === "property_type") {
    patch.property_type = value.trim() ? value.trim() : null;
  } else if (field === "settlement_deadline" || field === "due_diligence_deadline") {
    patch[field] = parseBoardDate(value);
  } else if (field === "public_visible") {
    patch.public_visible = value === "true" || value === "on" || value === "1";
  }

  const { error } = await supabase
    .from("properties")
    .update(patch)
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateProperty(id, nextSlug, existing.slug);
}

export async function createPropertyOnBoard(input: { address: string; stage: PropertyStage }) {
  const user = await requireUser();
  const address = input.address.trim();
  if (!address) throw new Error("Address is required.");
  if (!PROPERTY_STAGES.includes(input.stage)) throw new Error("Invalid property stage.");
  const supabase = await createClient();
  const slug = await uniquePropertySlug(supabase, address);
  const { data, error } = await supabase
    .from("properties")
    .insert({
      address,
      slug,
      stage: input.stage,
      price: null,
      beds: null,
      baths: null,
      square_feet: null,
      notes: null,
      erts_bba_expiration: null,
      seller_disclosure_deadline: null,
      due_diligence_deadline: null,
      finance_deadline: null,
      appraisal_deadline: null,
      settlement_deadline: null,
      earnest_money: null,
      commissions: null,
      tour_url: null,
      property_type: null,
      year_built: null,
      lot_size: null,
      garage_spaces: null,
      hoa_fee: null,
      top_selling_features: null,
      accessibility_features: null,
      nearby_community: null,
      remarks: null,
      public_visible: false,
      user_id: user.id,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  revalidateProperty(data.id, slug);
  return { id: data.id as string };
}

function revalidateBoard(board: BoardKind) {
  revalidatePath(board === "contacts" ? "/contacts" : "/properties");
}

function normalizeColumnName(value: string) {
  const name = value.trim().replace(/\s+/g, " ");
  if (!name) throw new Error("Column name is required.");
  if (name.length > 40) throw new Error("Column names must be 40 characters or fewer.");
  return name;
}

function isMissingBoardColumnType(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /could not find the 'type' column|column .*type.* does not exist/i.test(message)
  );
}

function missingBoardTables(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /does not exist|schema cache|could not find the table/i.test(message)
  );
}

async function removeBoardColumnFile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  stored: string | null | undefined,
) {
  const file = parseBoardColumnFile(stored ?? "");
  if (!file) return;
  await supabase.storage.from(BOARD_COLUMN_FILE_BUCKET).remove([file.path]);
}

export async function createBoardColumn(board: BoardKind, name: string, type: BoardColumnType = "text") {
  const user = await requireUser();
  if (!isBoardKind(board)) throw new Error("That board cannot have extra columns.");
  const columnName = normalizeColumnName(name);
  const columnType = isBoardColumnType(type) ? type : "text";
  const supabase = await createClient();
  const { data: existing, error: existingError } = await supabase
    .from("board_columns")
    .select("id, name, position")
    .eq("user_id", user.id)
    .eq("board", board);
  if (existingError) {
    if (missingBoardTables(existingError)) {
      throw new Error("Extra columns need the new board column tables. Run the SQL from this change, then refresh.");
    }
    throw new Error(existingError.message);
  }
  if ((existing ?? []).some((column) => String(column.name).toLowerCase() === columnName.toLowerCase())) {
    throw new Error(`A column named ${columnName} already exists on this board.`);
  }
  const nextPosition =
    (existing ?? []).reduce((max, column) => Math.max(max, Number(column.position ?? 0)), -1) + 1;
  const typedInsert = await supabase
    .from("board_columns")
    .insert({
      user_id: user.id,
      board,
      name: columnName,
      position: nextPosition,
      type: columnType,
    })
    .select("id, name, position, type")
    .single();
  let data = typedInsert.data;
  let error = typedInsert.error;
  if (isMissingBoardColumnType(error)) {
    if (columnType !== "text") {
      throw new Error("Column types need the new board column SQL. Run the SQL from this change, then refresh.");
    }
    const fallback = await supabase
      .from("board_columns")
      .insert({
        user_id: user.id,
        board,
        name: columnName,
        position: nextPosition,
      })
      .select("id, name, position")
      .single();
    data = fallback.data ? { ...fallback.data, type: "text" } : null;
    error = fallback.error;
  }
  if (error) {
    if (error.code === "23505") {
      throw new Error(`A column named ${columnName} already exists on this board.`);
    }
    throw new Error(error.message);
  }
  if (!data) throw new Error("Could not add that column.");
  revalidateBoard(board);
  return {
    id: data.id as string,
    name: data.name as string,
    position: Number(data.position ?? nextPosition),
    type: normalizeBoardColumnType(data.type),
  };
}

export async function updateBoardColumnValue(
  board: BoardKind,
  columnId: string,
  rowId: string,
  value: string,
) {
  const user = await requireUser();
  if (!isBoardKind(board)) throw new Error("That board cannot have extra columns.");
  const supabase = await createClient();
  const typed = await supabase
    .from("board_columns")
    .select("id, board, type")
    .eq("id", columnId)
    .eq("user_id", user.id)
    .eq("board", board)
    .maybeSingle();
  let column = typed.data;
  if (isMissingBoardColumnType(typed.error)) {
    const fallback = await supabase
      .from("board_columns")
      .select("id, board")
      .eq("id", columnId)
      .eq("user_id", user.id)
      .eq("board", board)
      .maybeSingle();
    column = fallback.data ? { ...fallback.data, type: "text" } : null;
  } else if (typed.error) {
    throw new Error(typed.error.message);
  }
  if (!column) throw new Error("Column not found.");
  const columnType = normalizeBoardColumnType(column.type);

  if (board === "contacts") {
    await ownedContact(supabase, rowId, user.id);
  } else {
    await ownedPropertyId(supabase, rowId, user.id);
  }

  const { data: previous } = await supabase
    .from("board_column_values")
    .select("value")
    .eq("column_id", columnId)
    .eq("row_id", rowId)
    .eq("user_id", user.id)
    .maybeSingle();

  const text = normalizeBoardColumnValue(columnType, value, {
    userId: user.id,
    columnId,
    rowId,
  });
  if (columnType === "file") {
    const previousFile = parseBoardColumnFile((previous?.value as string | null) ?? "");
    const nextFile = parseBoardColumnFile(text);
    if (previousFile && previousFile.path !== nextFile?.path) {
      await removeBoardColumnFile(supabase, previous?.value as string | null);
    }
  }
  if (!text) {
    const { error } = await supabase
      .from("board_column_values")
      .delete()
      .eq("column_id", columnId)
      .eq("row_id", rowId)
      .eq("user_id", user.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from("board_column_values").upsert(
      {
        column_id: columnId,
        row_id: rowId,
        user_id: user.id,
        value: text,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "column_id,row_id" },
    );
    if (error) throw new Error(error.message);
  }
  revalidateBoard(board);
}
