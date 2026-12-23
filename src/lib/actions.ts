"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CONTACT_STATUSES, DEMO_COOKIE, PROPERTY_STAGES } from "@/lib/constants";
import { getDemoState } from "@/lib/demo-store";
import { isDemoSession, requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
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

async function demoOrUser() {
  if (!isSupabaseConfigured()) {
    if (!(await isDemoSession())) throw new Error("You must be signed in.");
    return { demo: true as const, userId: "demo-user" };
  }
  const user = await requireUser();
  return { demo: false as const, userId: user.id };
}

export async function startDemoSession() {
  if (isSupabaseConfigured()) {
    redirect("/login");
  }
  const store = await cookies();
  store.set(DEMO_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  redirect("/dashboard");
}

export async function signOut() {
  const store = await cookies();
  store.delete(DEMO_COOKIE);
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

export async function saveProfile(formData: FormData) {
  const session = await demoOrUser();
  const payload = {
    name: emptyToNull(formData.get("name")),
    phone: emptyToNull(formData.get("phone")),
    email: emptyToNull(formData.get("email")),
    brokerage: emptyToNull(formData.get("brokerage")),
    updated_at: new Date().toISOString(),
  };
  if (session.demo) {
    Object.assign(getDemoState().profile, payload);
  } else {
    const supabase = await createClient();
    const { error } = await supabase.from("profiles").upsert({
      id: session.userId,
      ...payload,
    });
    if (error) throw new Error(error.message);
  }
  revalidatePath("/settings");
  revalidatePath("/dashboard");
}

export async function createGroup(formData: FormData) {
  const session = await demoOrUser();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Group name is required.");
  const description = emptyToNull(formData.get("description"));
  if (session.demo) {
    getDemoState().groups.push({
      id: crypto.randomUUID(),
      name,
      description,
      user_id: session.userId,
    });
  } else {
    const supabase = await createClient();
    const { error } = await supabase.from("groups").insert({
      name,
      description,
      user_id: session.userId,
    });
    if (error) throw new Error(error.message);
  }
  revalidatePath("/contacts");
}

export async function createContact(formData: FormData) {
  const session = await demoOrUser();
  const input = readContact(formData);
  const now = new Date().toISOString();
  if (session.demo) {
    getDemoState().contacts.push({
      id: crypto.randomUUID(),
      user_id: session.userId,
      ...input,
      created_at: now,
      updated_at: now,
    });
  } else {
    const supabase = await createClient();
    const { error } = await supabase.from("contacts").insert({
      ...input,
      user_id: session.userId,
    });
    if (error) throw new Error(error.message);
  }
  revalidatePath("/contacts");
  revalidatePath("/dashboard");
}

export async function updateContact(id: string, formData: FormData) {
  const session = await demoOrUser();
  const input = readContact(formData);
  if (session.demo) {
    const contact = getDemoState().contacts.find((item) => item.id === id);
    if (!contact) throw new Error("Contact not found.");
    Object.assign(contact, input, { updated_at: new Date().toISOString() });
  } else {
    const supabase = await createClient();
    const { error } = await supabase
      .from("contacts")
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", session.userId);
    if (error) throw new Error(error.message);
  }
  revalidatePath("/contacts");
  revalidatePath(`/contacts/${id}`);
  revalidatePath("/dashboard");
  redirect(`/contacts/${id}?saved=1`);
}

export async function deleteContact(id: string) {
  const session = await demoOrUser();
  if (session.demo) {
    const state = getDemoState();
    state.contacts = state.contacts.filter((item) => item.id !== id);
  } else {
    const supabase = await createClient();
    const { error } = await supabase
      .from("contacts")
      .delete()
      .eq("id", id)
      .eq("user_id", session.userId);
    if (error) throw new Error(error.message);
  }
  revalidatePath("/contacts");
  revalidatePath("/dashboard");
  redirect("/contacts");
}

export async function createProperty(formData: FormData) {
  const session = await demoOrUser();
  const input = readProperty(formData);
  const now = new Date().toISOString();
  let id = crypto.randomUUID();
  if (session.demo) {
    const state = getDemoState();
    if (state.properties.some((item) => item.slug === input.slug)) {
      input.slug = `${input.slug}-${id.slice(0, 6)}`;
    }
    state.properties.unshift({
      id,
      user_id: session.userId,
      address: input.address,
      slug: input.slug!,
      stage: input.stage,
      price: input.price,
      beds: input.beds,
      baths: input.baths,
      square_feet: input.square_feet,
      notes: input.notes,
      erts_bba_expiration: input.erts_bba_expiration,
      seller_disclosure_deadline: input.seller_disclosure_deadline,
      due_diligence_deadline: input.due_diligence_deadline,
      finance_deadline: input.finance_deadline,
      appraisal_deadline: input.appraisal_deadline,
      settlement_deadline: input.settlement_deadline,
      earnest_money: input.earnest_money,
      commissions: input.commissions,
      public_visible: input.public_visible,
      created_at: now,
      updated_at: now,
    });
  } else {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("properties")
      .insert({
        ...input,
        user_id: session.userId,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    id = data.id;
  }
  revalidatePath("/properties");
  revalidatePath("/dashboard");
  redirect(`/properties/${id}`);
}

export async function updateProperty(id: string, formData: FormData) {
  const session = await demoOrUser();
  const input = readProperty(formData);
  if (session.demo) {
    const property = getDemoState().properties.find((item) => item.id === id);
    if (!property) throw new Error("Property not found.");
    Object.assign(property, input, { updated_at: new Date().toISOString() });
  } else {
    const supabase = await createClient();
    const { error } = await supabase
      .from("properties")
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", session.userId);
    if (error) throw new Error(error.message);
  }
  revalidatePath("/properties");
  revalidatePath(`/properties/${id}`);
  revalidatePath(`/p/${input.slug}`);
  revalidatePath("/dashboard");
}

export async function deleteProperty(id: string) {
  const session = await demoOrUser();
  if (session.demo) {
    const state = getDemoState();
    state.properties = state.properties.filter((item) => item.id !== id);
    state.photos = state.photos.filter((item) => item.property_id !== id);
  } else {
    const supabase = await createClient();
    const { error } = await supabase
      .from("properties")
      .delete()
      .eq("id", id)
      .eq("user_id", session.userId);
    if (error) throw new Error(error.message);
  }
  revalidatePath("/properties");
  revalidatePath("/dashboard");
  redirect("/properties");
}

export async function addPropertyPhoto(propertyId: string, formData: FormData) {
  const session = await demoOrUser();
  const caption = emptyToNull(formData.get("caption"));
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Choose a photo to upload.");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Photos must be 8 MB or smaller.");
  }

  if (session.demo) {
    const buffer = Buffer.from(await file.arrayBuffer());
    const url = `data:${file.type || "image/jpeg"};base64,${buffer.toString("base64")}`;
    const state = getDemoState();
    const order = state.photos.filter((photo) => photo.property_id === propertyId).length;
    state.photos.push({
      id: crypto.randomUUID(),
      property_id: propertyId,
      url,
      caption,
      order,
    });
  } else {
    const supabase = await createClient();
    const { data: property } = await supabase
      .from("properties")
      .select("id")
      .eq("id", propertyId)
      .eq("user_id", session.userId)
      .maybeSingle();
    if (!property) throw new Error("Property not found.");
    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${session.userId}/${propertyId}/${crypto.randomUUID()}.${extension}`;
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
  }
  revalidatePath(`/properties/${propertyId}`);
}

export async function deletePropertyPhoto(propertyId: string, photoId: string) {
  const session = await demoOrUser();
  if (session.demo) {
    const state = getDemoState();
    state.photos = state.photos.filter((photo) => photo.id !== photoId);
  } else {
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
  }
  revalidatePath(`/properties/${propertyId}`);
}
