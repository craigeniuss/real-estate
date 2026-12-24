import { normalizeContactTypes } from "@/lib/contact-crm";
import { createClient } from "@/lib/supabase/server";
import {
  PAST_CLIENT_STATUS,
  PAST_CLIENT_TYPE,
  isMissingColumn,
  isMissingRelation,
} from "@/lib/transactions";

type ContactCloseColumns = {
  typesColumn: boolean;
  anniversaryColumn: boolean;
};

async function probeColumn(
  supabase: Awaited<ReturnType<typeof createClient>>,
  column: string,
) {
  const { error } = await supabase.from("contacts").select(column).limit(1);
  if (!error) return true;
  if (isMissingColumn(error) || isMissingRelation(error)) return false;
  throw new Error(error.message);
}

export async function probeContactCloseColumns(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<ContactCloseColumns> {
  return {
    typesColumn: await probeColumn(supabase, "types"),
    anniversaryColumn: await probeColumn(supabase, "home_anniversary"),
  };
}

async function applyAutomationCloseFacts(
  supabase: Awaited<ReturnType<typeof createClient>>,
  input: {
    contactId: string;
    userId: string;
    anniversary: string | null;
    closingDate: string | null;
  },
) {
  const { data: existing, error: readError } = await supabase
    .from("contact_automation_facts")
    .select("recruiting, website_lead_at, closing_date, home_anniversary")
    .eq("contact_id", input.contactId)
    .eq("user_id", input.userId)
    .maybeSingle();
  if (readError) {
    if (isMissingRelation(readError) || isMissingColumn(readError)) return;
    throw new Error(readError.message);
  }

  const { error } = await supabase.from("contact_automation_facts").upsert({
    contact_id: input.contactId,
    user_id: input.userId,
    closing_date: input.closingDate || existing?.closing_date || input.anniversary,
    home_anniversary: input.anniversary || existing?.home_anniversary || null,
    recruiting: existing?.recruiting ?? false,
    website_lead_at: existing?.website_lead_at ?? null,
    updated_at: new Date().toISOString(),
  });
  if (error && !isMissingRelation(error) && !isMissingColumn(error)) {
    throw new Error(error.message);
  }
}

export async function applyClosedContactFields(
  supabase: Awaited<ReturnType<typeof createClient>>,
  input: {
    contactId: string;
    userId: string;
    contactType: string;
    anniversary: string | null;
    closingDate?: string | null;
  },
) {
  void input.contactType;
  const { error: statusError } = await supabase
    .from("contacts")
    .update({
      status: PAST_CLIENT_STATUS,
      last_touch: new Date().toISOString().slice(0, 10),
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.contactId)
    .eq("user_id", input.userId);
  if (statusError) throw new Error(statusError.message);

  const { data: existingTags, error: tagsError } = await supabase
    .from("contact_tags")
    .select("name")
    .eq("contact_id", input.contactId)
    .eq("user_id", input.userId);
  if (tagsError && !isMissingRelation(tagsError)) throw new Error(tagsError.message);
  if (!tagsError) {
    const alreadyTagged = (existingTags ?? []).some(
      (tag) => String(tag.name).trim().toLowerCase() === PAST_CLIENT_TYPE.toLowerCase(),
    );
    if (!alreadyTagged) {
      const { error: tagError } = await supabase.from("contact_tags").insert({
        contact_id: input.contactId,
        user_id: input.userId,
        name: PAST_CLIENT_TYPE,
      });
      if (tagError && !isMissingRelation(tagError)) throw new Error(tagError.message);
    }
  }

  const columns = await probeContactCloseColumns(supabase);
  let typeApplied = !columns.typesColumn;
  let anniversaryApplied = !columns.anniversaryColumn;

  if (columns.typesColumn) {
    const { data: contact, error: readError } = await supabase
      .from("contacts")
      .select("types")
      .eq("id", input.contactId)
      .eq("user_id", input.userId)
      .maybeSingle();
    if (readError) throw new Error(readError.message);
    const nextTypes = normalizeContactTypes([
      ...normalizeContactTypes(contact?.types),
      PAST_CLIENT_TYPE,
    ]);
    const { error } = await supabase
      .from("contacts")
      .update({
        types: nextTypes,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.contactId)
      .eq("user_id", input.userId);
    if (error) throw new Error(error.message);
    typeApplied = nextTypes.includes("Past Client");
  }

  if (columns.anniversaryColumn && input.anniversary) {
    const { error } = await supabase
      .from("contacts")
      .update({
        home_anniversary: input.anniversary,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.contactId)
      .eq("user_id", input.userId);
    if (error) throw new Error(error.message);
    anniversaryApplied = true;
  } else if (!input.anniversary) {
    anniversaryApplied = true;
  }

  await applyAutomationCloseFacts(supabase, {
    contactId: input.contactId,
    userId: input.userId,
    anniversary: input.anniversary,
    closingDate: input.closingDate ?? input.anniversary,
  });

  return {
    typeColumn: columns.typesColumn ? "types" : null,
    anniversaryColumn: columns.anniversaryColumn ? "home_anniversary" : null,
    applied: Boolean(columns.typesColumn && columns.anniversaryColumn && typeApplied && anniversaryApplied),
  };
}

export async function applyPendingClosedContactFields(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
) {
  const { data, error } = await supabase
    .from("transactions")
    .select("id, contact_id, pending_contact_type, pending_home_anniversary, home_anniversary, closing_date")
    .eq("user_id", userId)
    .eq("stage", "closed")
    .is("contact_fields_applied_at", null)
    .not("contact_id", "is", null);
  if (error) {
    if (isMissingRelation(error) || isMissingColumn(error)) return;
    throw new Error(error.message);
  }

  for (const row of data ?? []) {
    const contactId = row.contact_id as string | null;
    if (!contactId) continue;
    const result = await applyClosedContactFields(supabase, {
      contactId,
      userId,
      contactType: (row.pending_contact_type as string | null) || PAST_CLIENT_TYPE,
      anniversary:
        (row.pending_home_anniversary as string | null) ||
        (row.home_anniversary as string | null),
      closingDate: (row.closing_date as string | null) || (row.home_anniversary as string | null),
    });
    if (result.applied) {
      await supabase
        .from("transactions")
        .update({ contact_fields_applied_at: new Date().toISOString() })
        .eq("id", row.id)
        .eq("user_id", userId);
    }
  }
}
