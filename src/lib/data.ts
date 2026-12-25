import { getDemoState } from "@/lib/demo-store";
import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { sortGroups } from "@/lib/groups";
import { normalizeBoardColumnType, type BoardKind, type PhotoSummary } from "@/lib/board";
import { normalizeContact } from "@/lib/contact-crm";
import { BOARD_COLUMN_FILE_BUCKET, parseBoardColumnFile } from "@/lib/board-column-files";
import type {
  BoardCustomColumns,
  Contact,
  ContactBoardExtras,
  ContactLink,
  ContactNote,
  ContactRelationship,
  ContactTags,
  Group,
  Profile,
  Property,
  PropertyPhoto,
  PublicListing,
  PublicSite,
  PublicSiteListing,
  Notification,
  PageView,
} from "@/lib/types";

function isMissingRelation(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /does not exist|schema cache|could not find the table/i.test(message)
  );
}

function isMissingColumn(error: { code?: string; message?: string } | null, column: string) {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    new RegExp(`could not find the '${column}' column|column .*${column}.* does not exist`, "i").test(
      message,
    )
  );
}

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
  return sortGroups((data ?? []) as Group[]);
}

export async function listContacts(options?: { archived?: boolean }): Promise<Contact[]> {
  const user = await requireUser();
  const supabase = await createClient();
  let query = supabase.from("contacts").select("*").eq("user_id", user.id).order("name");
  query = options?.archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return ((data ?? []) as Contact[]).map((contact) => normalizeContact(contact));
}

export async function contactCrmFieldsReady(): Promise<boolean> {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("contacts")
    .select("types, source, birthday, home_anniversary, tier")
    .eq("user_id", user.id)
    .limit(1);
  if (isMissingColumn(error, "types") || isMissingRelation(error)) return false;
  if (error) throw new Error(error.message);
  return true;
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

export async function listContactBoardExtras(): Promise<ContactBoardExtras> {
  const user = await requireUser();
  const supabase = await createClient();
  const notesByContact: ContactBoardExtras["notesByContact"] = {};
  const propertiesByContact: Record<string, ContactLink[]> = {};
  const relationshipsByContact: Record<string, ContactRelationship[]> = {};

  const { data: notes, error: notesError } = await supabase
    .from("contact_notes")
    .select("id, contact_id, body, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (notesError) throw new Error(notesError.message);
  for (const note of notes ?? []) {
    const contactId = note.contact_id as string;
    const current = notesByContact[contactId];
    if (!current) {
      notesByContact[contactId] = {
        id: note.id as string,
        body: note.body as string,
        count: 1,
      };
    } else {
      current.count += 1;
    }
  }

  const [{ data: propertyLinks, error: propertyError }, { data: properties, error: propertiesError }] =
    await Promise.all([
      supabase.from("contact_properties").select("contact_id, property_id").eq("user_id", user.id),
      supabase.from("properties").select("id, address").eq("user_id", user.id),
    ]);
  const linksReady = !isMissingRelation(propertyError);
  if (propertyError && linksReady) throw new Error(propertyError.message);
  if (propertiesError) throw new Error(propertiesError.message);
  const addresses = new Map((properties ?? []).map((property) => [property.id as string, property.address as string]));
  if (linksReady) {
    for (const link of propertyLinks ?? []) {
      const contactId = link.contact_id as string;
      const propertyId = link.property_id as string;
      const label = addresses.get(propertyId);
      if (!label) continue;
      const list = propertiesByContact[contactId] ?? [];
      list.push({ id: propertyId, label });
      propertiesByContact[contactId] = list;
    }
  }

  const [{ data: relationshipRows, error: relationshipError }, { data: contactNames, error: namesError }] =
    await Promise.all([
      supabase
        .from("contact_relationships")
        .select("contact_id, related_contact_id, relationship")
        .eq("user_id", user.id),
      supabase.from("contacts").select("id, name").eq("user_id", user.id),
    ]);
  if (relationshipError && !isMissingRelation(relationshipError)) {
    throw new Error(relationshipError.message);
  }
  if (namesError) throw new Error(namesError.message);
  const names = new Map((contactNames ?? []).map((contact) => [contact.id as string, contact.name as string]));
  if (!relationshipError) {
    for (const row of relationshipRows ?? []) {
      const contactId = row.contact_id as string;
      const relatedId = row.related_contact_id as string;
      const name = names.get(relatedId);
      if (!name) continue;
      const list = relationshipsByContact[contactId] ?? [];
      list.push({
        contact_id: relatedId,
        name,
        relationship: (row.relationship as string) || "Related",
      });
      relationshipsByContact[contactId] = list;
    }
  }

  return {
    notesByContact,
    propertiesByContact,
    relationshipsByContact,
    linksReady: linksReady && !isMissingRelation(relationshipError),
  };
}

export async function listContactTags(): Promise<ContactTags> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contact_tags")
    .select("contact_id, name")
    .eq("user_id", user.id)
    .order("name");
  if (isMissingRelation(error)) {
    return { ready: false, tagsByContact: {}, names: [] };
  }
  if (error) throw new Error(error.message);

  const tagsByContact: Record<string, string[]> = {};
  const names = new Map<string, string>();
  for (const row of data ?? []) {
    const contactId = row.contact_id as string;
    const name = String(row.name ?? "").trim();
    if (!name) continue;
    const list = tagsByContact[contactId] ?? [];
    if (!list.some((item) => item.toLowerCase() === name.toLowerCase())) {
      list.push(name);
      tagsByContact[contactId] = list;
    }
    const key = name.toLowerCase();
    if (!names.has(key)) names.set(key, name);
  }

  return {
    ready: true,
    tagsByContact,
    names: [...names.values()].sort((a, b) => a.localeCompare(b)),
  };
}

export async function listBoardCustomColumns(board: BoardKind): Promise<BoardCustomColumns> {
  const user = await requireUser();
  const supabase = await createClient();
  const typed = await supabase
    .from("board_columns")
    .select("id, name, position, type")
    .eq("user_id", user.id)
    .eq("board", board)
    .order("position")
    .order("created_at");
  let columns: { id: string; name: string; position: number; type?: string }[] | null = typed.data;
  let columnsError = typed.error;
  let typesReady = true;
  if (isMissingColumn(columnsError, "type")) {
    typesReady = false;
    const fallback = await supabase
      .from("board_columns")
      .select("id, name, position")
      .eq("user_id", user.id)
      .eq("board", board)
      .order("position")
      .order("created_at");
    columns = fallback.data;
    columnsError = fallback.error;
  }
  if (isMissingRelation(columnsError)) {
    return { ready: false, typesReady: false, columns: [], values: {}, fileUrls: {} };
  }
  if (columnsError) throw new Error(columnsError.message);

  const mapped = (columns ?? []).map((column) => ({
    id: column.id as string,
    name: column.name as string,
    position: Number(column.position ?? 0),
    type: normalizeBoardColumnType("type" in column ? column.type : "text"),
  }));
  const ids = mapped.map((column) => column.id);
  const values: BoardCustomColumns["values"] = {};
  const fileUrls: BoardCustomColumns["fileUrls"] = {};
  if (ids.length > 0) {
    const { data: rows, error: valuesError } = await supabase
      .from("board_column_values")
      .select("column_id, row_id, value")
      .eq("user_id", user.id)
      .in("column_id", ids);
    if (valuesError && !isMissingRelation(valuesError)) throw new Error(valuesError.message);
    const fileColumns = new Set(mapped.filter((column) => column.type === "file").map((column) => column.id));
    for (const row of rows ?? []) {
      const rowId = row.row_id as string;
      const columnId = row.column_id as string;
      const current = values[rowId] ?? {};
      current[columnId] = (row.value as string | null) ?? "";
      values[rowId] = current;
      if (fileColumns.has(columnId)) {
        const file = parseBoardColumnFile(current[columnId]);
        if (file?.path.startsWith(`${user.id}/`)) {
          const { data: signed } = await supabase.storage
            .from(BOARD_COLUMN_FILE_BUCKET)
            .createSignedUrl(file.path, 60 * 60 * 2);
          if (signed?.signedUrl) {
            const urls = fileUrls[rowId] ?? {};
            urls[columnId] = signed.signedUrl;
            fileUrls[rowId] = urls;
          }
        }
      }
    }
  }

  return {
    ready: true,
    typesReady,
    columns: mapped,
    values,
    fileUrls,
  };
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
  return data ? normalizeContact(data as Contact) : null;
}

export async function listProperties(options?: { archived?: boolean }): Promise<Property[]> {
  const user = await requireUser();
  const supabase = await createClient();
  let query = supabase
    .from("properties")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });
  query = options?.archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as Property[];
}

export async function listNotifications(): Promise<Notification[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(12);
  if (error) throw new Error(error.message);
  return (data ?? []) as Notification[];
}

export async function countUnreadNotifications(): Promise<number> {
  const user = await requireUser();
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .is("read_at", null);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function listRecentPageViews(): Promise<(PageView & { address: string })[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("page_views")
    .select("id, property_id, user_id, viewed_at")
    .eq("user_id", user.id)
    .order("viewed_at", { ascending: false })
    .limit(8);
  if (error) throw new Error(error.message);
  const views = (data ?? []) as PageView[];
  if (views.length === 0) return [];
  const ids = [...new Set(views.map((view) => view.property_id))];
  const { data: properties } = await supabase.from("properties").select("id, address").in("id", ids);
  const addresses = new Map((properties ?? []).map((property) => [property.id, property.address as string]));
  return views.map((view) => ({
    ...view,
    address: addresses.get(view.property_id) ?? "Listing",
  }));
}

export async function searchWorkspace(query: string): Promise<{
  contacts: Contact[];
  properties: Property[];
}> {
  const needle = query.trim().toLowerCase();
  if (!needle) return { contacts: [], properties: [] };
  const [contacts, archivedContacts, properties, archivedProperties] = await Promise.all([
    listContacts(),
    listContacts({ archived: true }),
    listProperties(),
    listProperties({ archived: true }),
  ]);
  const contactHaystack = (contact: Contact) =>
    [
      contact.name,
      contact.phone,
      contact.phone_2,
      contact.email,
      contact.email_2,
      contact.notes,
      contact.source,
      contact.tier,
      ...contact.types,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
  const propertyHaystack = (property: Property) =>
    [property.address, property.slug, property.stage, property.notes, property.commissions]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
  return {
    contacts: [...contacts, ...archivedContacts].filter((contact) => contactHaystack(contact).includes(needle)),
    properties: [...properties, ...archivedProperties].filter((property) =>
      propertyHaystack(property).includes(needle),
    ),
  };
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

export async function listPhotoSummaries(): Promise<Record<string, PhotoSummary>> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("property_photos")
    .select("property_id, url, order")
    .order("order");
  if (error) throw new Error(error.message);
  const summaries: Record<string, PhotoSummary> = {};
  for (const photo of data ?? []) {
    const propertyId = photo.property_id as string;
    const current = summaries[propertyId] ?? { count: 0, heroUrl: null };
    current.count += 1;
    if (!current.heroUrl) current.heroUrl = photo.url as string;
    summaries[propertyId] = current;
  }
  return summaries;
}

export async function getPublicListing(slug: string): Promise<PublicListing | null> {
  if (!isSupabaseConfigured()) {
    const state = getDemoState();
    const property = state.properties.find(
      (item) => item.slug === slug && item.public_visible && !item.archived_at,
    );
    if (!property) return null;
    return {
      property,
      photos: state.photos
        .filter((photo) => photo.property_id === property.id)
        .sort((a, b) => a.order - b.order),
      agent: publicAgentFrom(state.profile),
    };
  }

  const supabase = await createClient();
  const { data: property } = await supabase
    .from("properties")
    .select("*")
    .eq("slug", slug)
    .eq("public_visible", true)
    .is("archived_at", null)
    .maybeSingle();
  if (!property) return null;

  const [{ data: photos }, agentResult] = await Promise.all([
    supabase
      .from("property_photos")
      .select("*")
      .eq("property_id", property.id)
      .order("order"),
    supabase
      .from("profiles")
      .select("name, phone, email, brokerage, photo_url, logo_url, bio, bio_long")
      .eq("id", property.user_id)
      .maybeSingle(),
  ]);

  let agent: {
    name?: string | null;
    phone?: string | null;
    email?: string | null;
    brokerage?: string | null;
    photo_url?: string | null;
    logo_url?: string | null;
    bio?: string | null;
    bio_long?: string | null;
  } | null = agentResult.data;
  if (agentResult.error && (isMissingColumn(agentResult.error, "bio") || isMissingColumn(agentResult.error, "bio_long"))) {
    const fallback = await supabase
      .from("profiles")
      .select("name, phone, email, brokerage, photo_url, logo_url")
      .eq("id", property.user_id)
      .maybeSingle();
    agent = fallback.data;
  }

  return {
    property: property as Property,
    photos: (photos ?? []) as PropertyPhoto[],
    agent: publicAgentFrom(agent),
  };
}

function publicAgentFrom(
  agent:
    | {
        name?: string | null;
        phone?: string | null;
        email?: string | null;
        brokerage?: string | null;
        photo_url?: string | null;
        logo_url?: string | null;
        bio?: string | null;
        bio_long?: string | null;
      }
    | null
    | undefined,
): PublicListing["agent"] {
  return {
    name: agent?.name ?? null,
    phone: agent?.phone ?? null,
    email: agent?.email ?? null,
    brokerage: agent?.brokerage ?? null,
    photo_url: agent?.photo_url ?? null,
    logo_url: agent?.logo_url ?? null,
    bio: agent?.bio ?? null,
    bio_long: agent?.bio_long ?? null,
  };
}

function demoPublicSite(): PublicSite {
  const state = getDemoState();
  const sold = state.properties.filter((property) => property.stage === "sold" && !property.archived_at);
  const listings: PublicSiteListing[] = state.properties
    .filter((property) => property.public_visible && !property.archived_at)
    .map((property) => {
      const photo = state.photos
        .filter((item) => item.property_id === property.id)
        .sort((a, b) => a.order - b.order)[0];
      return {
        slug: property.slug,
        address: property.address,
        price: property.price,
        beds: property.beds,
        baths: property.baths,
        square_feet: property.square_feet,
        photo_url: photo?.url ?? null,
      };
    });
  return {
    agent: publicAgentFrom(state.profile),
    homes_sold: sold.length,
    sales_volume: sold.reduce((sum, property) => sum + (property.price ?? 0), 0),
    listings,
  };
}

export async function getAgentSalesStats(): Promise<{ homes_sold: number; sales_volume: number }> {
  const properties = await listProperties();
  const sold = properties.filter((property) => property.stage === "sold");
  return {
    homes_sold: sold.length,
    sales_volume: sold.reduce((sum, property) => sum + (property.price ?? 0), 0),
  };
}

export async function getPublicSite(): Promise<PublicSite> {
  if (!isSupabaseConfigured()) {
    return demoPublicSite();
  }

  const supabase = await createClient();
  const { data: site } = await supabase.rpc("get_public_site");
  const payload = (site ?? {}) as {
    agent?: PublicSite["agent"] | null;
    homes_sold?: number | null;
    sales_volume?: number | null;
  };

  const { data: properties } = await supabase
    .from("properties")
    .select("id, slug, address, price, beds, baths, square_feet")
    .eq("public_visible", true)
    .is("archived_at", null)
    .order("updated_at", { ascending: false });

  const propertyIds = (properties ?? []).map((property) => property.id as string);
  const photosByProperty = new Map<string, string>();
  if (propertyIds.length > 0) {
    const { data: photos } = await supabase
      .from("property_photos")
      .select("property_id, url, order")
      .in("property_id", propertyIds)
      .order("order");
    for (const photo of photos ?? []) {
      const propertyId = photo.property_id as string;
      if (!photosByProperty.has(propertyId)) {
        photosByProperty.set(propertyId, photo.url as string);
      }
    }
  }

  let agent = payload.agent ?? null;
  if (!agent && properties && properties.length > 0) {
    const listing = await getPublicListing((properties[0] as { slug: string }).slug);
    agent = listing?.agent ?? null;
  }

  return {
    agent: publicAgentFrom(agent),
    homes_sold: Number(payload.homes_sold ?? 0) || 0,
    sales_volume: Number(payload.sales_volume ?? 0) || 0,
    listings: (properties ?? []).map((property) => ({
      slug: property.slug as string,
      address: property.address as string,
      price: property.price == null ? null : Number(property.price),
      beds: property.beds == null ? null : Number(property.beds),
      baths: property.baths == null ? null : Number(property.baths),
      square_feet: property.square_feet == null ? null : Number(property.square_feet),
      photo_url: photosByProperty.get(property.id as string) ?? null,
    })),
  };
}
