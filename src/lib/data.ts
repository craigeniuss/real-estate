import { getDemoState } from "@/lib/demo-store";
import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type {
  Contact,
  Group,
  Profile,
  Property,
  PropertyPhoto,
  PublicListing,
  ContactNote,
} from "@/lib/types";

export async function getProfile(): Promise<Profile | null> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return (data as Profile | null) ?? null;
}

export async function listGroups(): Promise<Group[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("groups")
    .select("*")
    .eq("user_id", user.id)
    .order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as Group[];
}

export async function listContacts(): Promise<Contact[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .select("*")
    .eq("user_id", user.id)
    .order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as Contact[];
}

export async function listContactNotes(contactId: string): Promise<ContactNote[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contact_notes")
    .select("*")
    .eq("contact_id", contactId)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as ContactNote[];
}

export async function getContact(id: string): Promise<Contact | null> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("contacts")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  return (data as Contact | null) ?? null;
}

export async function listProperties(): Promise<Property[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Property[];
}

export async function getProperty(id: string): Promise<Property | null> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("properties")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  return (data as Property | null) ?? null;
}

export async function listPhotos(propertyId: string): Promise<PropertyPhoto[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("property_photos")
    .select("*")
    .eq("property_id", propertyId)
    .order("order");
  if (error) throw new Error(error.message);
  return (data ?? []) as PropertyPhoto[];
}

export async function getPublicListing(slug: string): Promise<PublicListing | null> {
  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const property = state.properties.find(
      (item) => item.slug === slug && item.public_visible,
    );
    if (!property) return null;
    return {
      property,
      photos: state.photos
        .filter((photo) => photo.property_id === property.id)
        .sort((a, b) => a.order - b.order),
      agent: {
        name: state.profile.name,
        phone: state.profile.phone,
        email: state.profile.email,
        brokerage: state.profile.brokerage,
        photo_url: state.profile.photo_url ?? null,
      },
    };
  }

  const supabase = await createClient();
  const { data: property } = await supabase
    .from("properties")
    .select("*")
    .eq("slug", slug)
    .eq("public_visible", true)
    .maybeSingle();
  if (!property) return null;

  const [{ data: photos }, { data: agent }] = await Promise.all([
    supabase
      .from("property_photos")
      .select("*")
      .eq("property_id", property.id)
      .order("order"),
    supabase
      .from("profiles")
      .select("name, phone, email, brokerage, photo_url")
      .eq("id", property.user_id)
      .maybeSingle(),
  ]);

  return {
    property: property as Property,
    photos: (photos ?? []) as PropertyPhoto[],
    agent: {
      name: agent?.name ?? null,
      phone: agent?.phone ?? null,
      email: agent?.email ?? null,
      brokerage: agent?.brokerage ?? null,
      photo_url: agent?.photo_url ?? null,
    },
  };
}
