"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { CONTACT_STATUSES, PROPERTY_STAGES } from "@/lib/constants";
import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { ContactInput, ContactStatus, PropertyInput, PropertyStage } from "@/lib/types";
import { slugify } from "@/lib/utils";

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
  };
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
    public_visible: formData.get("public_visible") === "on",
  };
}

export async function saveProfile(formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    name: emptyToNull(formData.get("name")),
    phone: emptyToNull(formData.get("phone")),
    email: emptyToNull(formData.get("email")),
    brokerage: emptyToNull(formData.get("brokerage")),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
  revalidatePath("/dashboard");
}

export async function createGroup(formData: FormData) {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Group name is required.");
  const supabase = await createClient();
  const { error } = await supabase.from("groups").insert({
    name,
    description: emptyToNull(formData.get("description")),
    user_id: user.id,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/contacts");
}

export async function createContact(formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("contacts").insert({
    ...readContact(formData),
    user_id: user.id,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/contacts");
  revalidatePath("/dashboard");
}

export async function updateContact(id: string, formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("contacts")
    .update({ ...readContact(formData), updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidatePath("/contacts");
  revalidatePath(`/contacts/${id}`);
  revalidatePath("/dashboard");
  redirect(`/contacts/${id}?saved=1`);
}

export async function deleteContact(id: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("contacts")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidatePath("/contacts");
  revalidatePath("/dashboard");
  redirect("/contacts");
}

export async function createProperty(formData: FormData) {
  const user = await requireUser();
  const input = readProperty(formData);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .insert({
      ...input,
      user_id: user.id,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  revalidatePath("/properties");
  revalidatePath("/dashboard");
  redirect(`/properties/${data.id}`);
}

export async function updateProperty(id: string, formData: FormData) {
  const user = await requireUser();
  const input = readProperty(formData);
  const supabase = await createClient();
  const { error } = await supabase
    .from("properties")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidatePath("/properties");
  revalidatePath(`/properties/${id}`);
  revalidatePath(`/p/${input.slug}`);
  revalidatePath("/dashboard");
}

export async function deleteProperty(id: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("properties")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidatePath("/properties");
  revalidatePath("/dashboard");
  redirect("/properties");
}

export async function addPropertyPhoto(propertyId: string, formData: FormData) {
  const user = await requireUser();
  const caption = emptyToNull(formData.get("caption"));
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Choose a photo to upload.");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Photos must be 8 MB or smaller.");
  }

  const supabase = await createClient();
  const { data: property } = await supabase
    .from("properties")
    .select("id")
    .eq("id", propertyId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!property) throw new Error("Property not found.");
  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${user.id}/${propertyId}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from("property-photos")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) throw new Error(uploadError.message);
  const { data: publicUrl } = supabase.storage.from("property-photos").getPublicUrl(path);
  const { count } = await supabase
    .from("property_photos")
    .select("id", { count: "exact", head: true })
    .eq("property_id", propertyId);
  const { error } = await supabase.from("property_photos").insert({
    property_id: propertyId,
    url: publicUrl.publicUrl,
    caption,
    order: count ?? 0,
  });
  if (error) throw new Error(error.message);
  revalidatePath(`/properties/${propertyId}`);
}

export async function deletePropertyPhoto(propertyId: string, photoId: string) {
  await requireUser();
  const supabase = await createClient();
  const { data: photo } = await supabase
    .from("property_photos")
    .select("id, url, property_id")
    .eq("id", photoId)
    .maybeSingle();
  if (!photo) throw new Error("Photo not found.");
  const marker = "/property-photos/";
  const index = photo.url.indexOf(marker);
  if (index >= 0) {
    const path = decodeURIComponent(photo.url.slice(index + marker.length));
    await supabase.storage.from("property-photos").remove([path]);
  }
  const { error } = await supabase.from("property_photos").delete().eq("id", photoId);
  if (error) throw new Error(error.message);
  revalidatePath(`/properties/${propertyId}`);
}
