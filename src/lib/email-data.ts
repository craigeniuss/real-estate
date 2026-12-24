import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { listPhotoSummaries, listProperties } from "@/lib/data";
import {
  isMissingRelation,
  normalizeBlocks,
  propertyOptionFrom,
  type EmailList,
  type EmailPropertyOption,
  type EmailSubscriber,
  type EmailSubscriberStatus,
  type EmailTag,
  type EmailTemplate,
} from "@/lib/email-marketing";

export type EmailWorkspace = {
  ready: boolean;
  lists: EmailList[];
  subscribers: EmailSubscriber[];
  tags: EmailTag[];
  templates: EmailTemplate[];
};

const EMPTY_WORKSPACE: EmailWorkspace = {
  ready: false,
  lists: [],
  subscribers: [],
  tags: [],
  templates: [],
};

export async function getEmailWorkspace(): Promise<EmailWorkspace> {
  const user = await requireUser();
  const supabase = await createClient();

  const [
    { data: lists, error: listsError },
    { data: subscribers, error: subscribersError },
    { data: members, error: membersError },
    { data: tags, error: tagsError },
    { data: subscriberTags, error: subscriberTagsError },
    { data: templates, error: templatesError },
  ] = await Promise.all([
    supabase.from("email_lists").select("*").eq("user_id", user.id).order("name"),
    supabase.from("email_subscribers").select("*").eq("user_id", user.id).order("name"),
    supabase.from("email_list_members").select("list_id, subscriber_id").eq("user_id", user.id),
    supabase.from("email_tags").select("*").eq("user_id", user.id).order("name"),
    supabase.from("email_subscriber_tags").select("subscriber_id, tag_id").eq("user_id", user.id),
    supabase.from("email_templates").select("*").eq("user_id", user.id).order("updated_at", { ascending: false }),
  ]);

  const missing = [
    listsError,
    subscribersError,
    membersError,
    tagsError,
    subscriberTagsError,
    templatesError,
  ].some((error) => isMissingRelation(error));
  if (missing) return EMPTY_WORKSPACE;

  const firstError = [
    listsError,
    subscribersError,
    membersError,
    tagsError,
    subscriberTagsError,
    templatesError,
  ].find(Boolean);
  if (firstError) throw new Error(firstError.message);

  const tagById = new Map((tags ?? []).map((tag) => [tag.id as string, tag as EmailTag]));
  const listsBySubscriber = new Map<string, string[]>();
  const tagsBySubscriber = new Map<string, EmailTag[]>();
  const countByList = new Map<string, number>();

  for (const member of members ?? []) {
    const listId = member.list_id as string;
    const subscriberId = member.subscriber_id as string;
    const current = listsBySubscriber.get(subscriberId) ?? [];
    current.push(listId);
    listsBySubscriber.set(subscriberId, current);
    countByList.set(listId, (countByList.get(listId) ?? 0) + 1);
  }

  for (const row of subscriberTags ?? []) {
    const tag = tagById.get(row.tag_id as string);
    if (!tag) continue;
    const subscriberId = row.subscriber_id as string;
    const current = tagsBySubscriber.get(subscriberId) ?? [];
    current.push(tag);
    tagsBySubscriber.set(subscriberId, current);
  }

  return {
    ready: true,
    lists: ((lists ?? []) as Omit<EmailList, "subscriber_count">[]).map((list) => ({
      ...list,
      subscriber_count: countByList.get(list.id) ?? 0,
    })),
    subscribers: ((subscribers ?? []) as Omit<EmailSubscriber, "list_ids" | "tags">[]).map((subscriber) => ({
      ...subscriber,
      status: subscriber.status as EmailSubscriberStatus,
      list_ids: listsBySubscriber.get(subscriber.id) ?? [],
      tags: (tagsBySubscriber.get(subscriber.id) ?? []).sort((a, b) => a.name.localeCompare(b.name)),
    })),
    tags: (tags ?? []) as EmailTag[],
    templates: ((templates ?? []) as Array<Omit<EmailTemplate, "blocks" | "category"> & { blocks: unknown; category?: string | null }>).map(
      (template) => ({
        ...template,
        category:
          template.category &&
          ["Just Listed", "Just Sold", "Market Update", "Past Client Check-in", "Buyer Alert", "Recruiting"].includes(
            template.category,
          )
            ? (template.category as EmailTemplate["category"])
            : null,
        blocks: normalizeBlocks(template.blocks),
      }),
    ),
  };
}

export async function getEmailTemplate(id: string): Promise<EmailTemplate | null> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("email_templates")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (isMissingRelation(error)) return null;
  if (error) throw new Error(error.message);
  if (!data) return null;
  const category = typeof data.category === "string" ? data.category : null;
  return {
    ...(data as Omit<EmailTemplate, "blocks" | "category">),
    category:
      category &&
      ["Just Listed", "Just Sold", "Market Update", "Past Client Check-in", "Buyer Alert", "Recruiting"].includes(
        category,
      )
        ? (category as EmailTemplate["category"])
        : null,
    blocks: normalizeBlocks(data.blocks),
  };
}

export async function listEmailPropertyOptions(): Promise<EmailPropertyOption[]> {
  const [properties, photos] = await Promise.all([listProperties(), listPhotoSummaries()]);
  return properties
    .filter((property) => !property.archived_at)
    .map((property) => propertyOptionFrom(property, photos[property.id]?.heroUrl ?? null));
}
