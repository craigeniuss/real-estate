import { getDemoState } from "@/lib/demo-store";
import { isDemoSession, requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type {
  Contact,
  Group,
  Profile,
  Property,
  PropertyPhoto,
  PublicListing,
} from "@/lib/types";

async function usingDemo() {
  return !isSupabaseConfigured() && (await isDemoSession());
}

export async function getProfile(): Promise<Profile | null> {
  if (await usingDemo()) return getDemoState().profile;
  if (!isSupabaseConfigured()) return null;
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return (data as Profile | null) ?? null;
}

export async function listGroups(): Promise<Group[]> {
  if (await usingDemo()) return getDemoState().groups;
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
  if (await usingDemo()) {
    return [...getDemoState().contacts].sort((a, b) => a.name.localeCompare(b.name));
  }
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

export async function getContact(id: string): Promise<Contact | null> {
  if (await usingDemo()) {
    return getDemoState().contacts.find((contact) => contact.id === id) ?? null;
  }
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
  if (await usingDemo()) {
    return [...getDemoState().properties].sort((a, b) =>
      b.updated_at.localeCompare(a.updated_at),
    );
  }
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
  if (await usingDemo()) {
    return getDemoState().properties.find((property) => property.id === id) ?? null;
  }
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
  if (await usingDemo()) {
    return getDemoState()
      .photos.filter((photo) => photo.property_id === propertyId)
      .sort((a, b) => a.order - b.order);
  }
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
      .select("name, phone, email, brokerage")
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
    },
  };
}
