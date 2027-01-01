"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidEmail, normalizeEmail } from "@/lib/email";
import {
  EMAIL_SUBSCRIBER_STATUSES,
  normalizeBlocks,
  isEmailTemplateCategory,
  parseEmailImportCsv,
  parseTagNames,
  starterTemplateBlocks,
  type EmailBlock,
  type EmailSubscriberStatus,
} from "@/lib/email-marketing";
import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

function revalidateEmail(templateId?: string) {
  revalidatePath("/email");
  revalidatePath("/email/lists");
  revalidatePath("/email/subscribers");
  revalidatePath("/email/templates");
  revalidatePath("/marketing");
  revalidatePath("/marketing/lists");
  revalidatePath("/marketing/subscribers");
  revalidatePath("/marketing/templates");
  if (templateId) {
    revalidatePath(`/email/templates/${templateId}`);
    revalidatePath(`/marketing/templates/${templateId}`);
  }
}

function requireName(value: FormDataEntryValue | string | null, label: string, max: number) {
  const name = String(value ?? "").trim().replace(/\s+/g, " ");
  if (!name) throw new Error(`${label} is required.`);
  if (name.length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
  return name;
}

function readStatus(value: FormDataEntryValue | string | null): EmailSubscriberStatus {
  const status = String(value ?? "subscribed") as EmailSubscriberStatus;
  if (!EMAIL_SUBSCRIBER_STATUSES.includes(status)) throw new Error("Invalid subscriber status.");
  return status;
}

async function ownedList(
  supabase: Awaited<ReturnType<typeof createClient>>,
  listId: string,
  userId: string,
) {
  const { data, error } = await supabase
    .from("email_lists")
    .select("id")
    .eq("id", listId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("List not found.");
}

async function ownedSubscriber(
  supabase: Awaited<ReturnType<typeof createClient>>,
  subscriberId: string,
  userId: string,
) {
  const { data, error } = await supabase
    .from("email_subscribers")
    .select("id")
    .eq("id", subscriberId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Subscriber not found.");
}

async function ensureTag(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  rawName: string,
) {
  const name = requireName(rawName, "Tag", 40);
  const { data: existing, error: existingError } = await supabase
    .from("email_tags")
    .select("id, name")
    .eq("user_id", userId);
  if (existingError) throw new Error(existingError.message);
  const match = (existing ?? []).find((tag) => String(tag.name).toLowerCase() === name.toLowerCase());
  if (match) return match.id as string;
  const { data, error } = await supabase
    .from("email_tags")
    .insert({ user_id: userId, name })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

async function upsertSubscriber(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  input: { name: string; email: string; status: EmailSubscriberStatus },
) {
  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) throw new Error("Enter a valid email address.");
  const name = requireName(input.name, "Name", 120);

  const { data: existing, error: existingError } = await supabase
    .from("email_subscribers")
    .select("id")
    .eq("user_id", userId)
    .eq("email", email)
    .maybeSingle();
  if (existingError) throw new Error(existingError.message);

  if (existing) {
    const { error } = await supabase
      .from("email_subscribers")
      .update({
        name,
        status: input.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    return existing.id as string;
  }

  const { data, error } = await supabase
    .from("email_subscribers")
    .insert({
      user_id: userId,
      name,
      email,
      status: input.status,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

async function addToList(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  listId: string,
  subscriberId: string,
) {
  await ownedList(supabase, listId, userId);
  const { error } = await supabase.from("email_list_members").upsert(
    {
      list_id: listId,
      subscriber_id: subscriberId,
      user_id: userId,
    },
    { onConflict: "list_id,subscriber_id" },
  );
  if (error) throw new Error(error.message);
}

async function assignTags(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  subscriberId: string,
  names: string[],
) {
  for (const name of names) {
    const tagId = await ensureTag(supabase, userId, name);
    const { error } = await supabase.from("email_subscriber_tags").upsert(
      {
        subscriber_id: subscriberId,
        tag_id: tagId,
        user_id: userId,
      },
      { onConflict: "subscriber_id,tag_id" },
    );
    if (error) throw new Error(error.message);
  }
}

export async function createEmailList(formData: FormData) {
  const user = await requireUser();
  const name = requireName(formData.get("name"), "List name", 80);
  const supabase = await createClient();
  const { error } = await supabase.from("email_lists").insert({ user_id: user.id, name });
  if (error) {
    if (error.code === "23505") throw new Error("A list with that name already exists.");
    throw new Error(error.message);
  }
  revalidateEmail();
}

export async function renameEmailList(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const name = requireName(formData.get("name"), "List name", 80);
  const supabase = await createClient();
  const { error } = await supabase
    .from("email_lists")
    .update({ name, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) {
    if (error.code === "23505") throw new Error("A list with that name already exists.");
    throw new Error(error.message);
  }
  revalidateEmail();
}

export async function deleteEmailList(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("email_lists").delete().eq("id", id).eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateEmail();
}

export async function addEmailSubscriber(formData: FormData) {
  const user = await requireUser();
  const name = requireName(formData.get("name"), "Name", 120);
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const listId = String(formData.get("list_id") ?? "").trim();
  const tagNames = parseTagNames(String(formData.get("tags") ?? ""));
  const supabase = await createClient();
  const subscriberId = await upsertSubscriber(supabase, user.id, {
    name,
    email,
    status: "subscribed",
  });
  if (listId) await addToList(supabase, user.id, listId, subscriberId);
  if (tagNames.length > 0) await assignTags(supabase, user.id, subscriberId, tagNames);
  revalidateEmail();
}

export async function importEmailSubscribersFromCsv(csvText: string, listId?: string | null) {
  const user = await requireUser();
  const preview = parseEmailImportCsv(csvText);
  const supabase = await createClient();
  if (listId) await ownedList(supabase, listId, user.id);

  let imported = 0;
  let skipped = 0;
  for (const row of preview.rows) {
    if (row.skip) {
      skipped += 1;
      continue;
    }
    const subscriberId = await upsertSubscriber(supabase, user.id, {
      name: row.name,
      email: row.email,
      status: row.status,
    });
    if (listId) await addToList(supabase, user.id, listId, subscriberId);
    if (row.tags.length > 0) await assignTags(supabase, user.id, subscriberId, row.tags);
    imported += 1;
  }
  revalidateEmail();
  return { imported, skipped };
}

export async function updateEmailSubscriberStatus(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const status = readStatus(formData.get("status"));
  const supabase = await createClient();
  const { error } = await supabase
    .from("email_subscribers")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateEmail();
}

export async function setEmailSubscriberLists(formData: FormData) {
  const user = await requireUser();
  const subscriberId = String(formData.get("subscriber_id") ?? "");
  const listIds = formData.getAll("list_id").map((value) => String(value)).filter(Boolean);
  const supabase = await createClient();
  await ownedSubscriber(supabase, subscriberId, user.id);

  const { data: ownedLists, error: listsError } = await supabase
    .from("email_lists")
    .select("id")
    .eq("user_id", user.id)
    .in("id", listIds.length > 0 ? listIds : ["00000000-0000-0000-0000-000000000000"]);
  if (listsError) throw new Error(listsError.message);
  const allowed = new Set((ownedLists ?? []).map((list) => list.id as string));
  const nextIds = listIds.filter((id) => allowed.has(id));

  const { error: deleteError } = await supabase
    .from("email_list_members")
    .delete()
    .eq("subscriber_id", subscriberId)
    .eq("user_id", user.id);
  if (deleteError) throw new Error(deleteError.message);

  if (nextIds.length > 0) {
    const { error } = await supabase.from("email_list_members").insert(
      nextIds.map((listId) => ({
        list_id: listId,
        subscriber_id: subscriberId,
        user_id: user.id,
      })),
    );
    if (error) throw new Error(error.message);
  }
  revalidateEmail();
}

export async function addEmailSubscriberTag(formData: FormData) {
  const user = await requireUser();
  const subscriberId = String(formData.get("subscriber_id") ?? "");
  const name = requireName(formData.get("name"), "Tag", 40);
  const supabase = await createClient();
  await ownedSubscriber(supabase, subscriberId, user.id);
  await assignTags(supabase, user.id, subscriberId, [name]);
  revalidateEmail();
}

export async function removeEmailSubscriberTag(formData: FormData) {
  const user = await requireUser();
  const subscriberId = String(formData.get("subscriber_id") ?? "");
  const tagId = String(formData.get("tag_id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase
    .from("email_subscriber_tags")
    .delete()
    .eq("subscriber_id", subscriberId)
    .eq("tag_id", tagId)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateEmail();
}

export async function createEmailTag(formData: FormData) {
  const user = await requireUser();
  const name = requireName(formData.get("name"), "Tag", 40);
  const supabase = await createClient();
  await ensureTag(supabase, user.id, name);
  revalidateEmail();
}

export async function deleteEmailSubscriber(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase
    .from("email_subscribers")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateEmail();
}

export async function createEmailTemplate(formData: FormData) {
  const user = await requireUser();
  const name = requireName(formData.get("name"), "Template name", 120);
  const subject = String(formData.get("subject") ?? "").trim();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("email_templates")
    .insert({
      user_id: user.id,
      name,
      subject,
      blocks: starterTemplateBlocks(),
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  revalidateEmail(data.id);
  redirect(`/marketing/templates/${data.id}`);
}

export async function saveEmailTemplate(input: {
  id: string;
  name: string;
  subject: string;
  blocks: EmailBlock[];
  category?: string | null;
}) {
  const user = await requireUser();
  const name = requireName(input.name, "Template name", 120);
  const subject = input.subject.trim();
  const blocks = normalizeBlocks(input.blocks);
  const supabase = await createClient();
  const patch: Record<string, unknown> = {
    name,
    subject,
    blocks,
    updated_at: new Date().toISOString(),
  };
  if (input.category !== undefined) {
    const category = String(input.category ?? "").trim();
    if (category && !isEmailTemplateCategory(category)) {
      throw new Error("Choose a valid template category.");
    }
    patch.category = category || null;
  }
  const { error } = await supabase
    .from("email_templates")
    .update(patch)
    .eq("id", input.id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateEmail(input.id);
}

export async function duplicateEmailTemplate(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { data: existing, error: existingError } = await supabase
    .from("email_templates")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (existingError) throw new Error(existingError.message);
  if (!existing) throw new Error("Template not found.");
  const { data, error } = await supabase
    .from("email_templates")
    .insert({
      user_id: user.id,
      name: `${String(existing.name)} copy`.slice(0, 120),
      subject: existing.subject,
      blocks: normalizeBlocks(existing.blocks),
      ...(typeof existing.category === "string" || existing.category === null
        ? { category: existing.category }
        : {}),
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  revalidateEmail(data.id);
  redirect(`/marketing/templates/${data.id}`);
}

export async function deleteEmailTemplate(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase
    .from("email_templates")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateEmail();
  redirect("/marketing/templates");
}
