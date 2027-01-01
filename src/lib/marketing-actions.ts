"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getProperty, listContacts } from "@/lib/data";
import { getEmailTemplate, getEmailWorkspace, listEmailPropertyOptions } from "@/lib/email-data";
import { isValidEmail, normalizeEmail } from "@/lib/email";
import { EMAIL_TEMPLATE_CATEGORIES, type EmailTemplateCategory } from "@/lib/email-marketing";
import {
  MARKETING_EMAIL_SETUP_MESSAGE,
  MARKETING_LIST_PAST_CLIENTS,
  MARKETING_LIST_SOI,
  MARKETING_PROVIDER_MESSAGE,
  MARKETING_SETUP_MESSAGE,
  audienceIsEmpty,
  isMarketingCategory,
  isMissingMarketingRelation,
  normalizeAudience,
  renderCampaignEmail,
  starterSubject,
  starterTemplateBlocks,
  subscriberEmail,
  type MarketingAudience,
  type MarketingCampaignStatus,
} from "@/lib/marketing";
import { getMarketingCampaign } from "@/lib/marketing-data";
import { marketingEmailConfigured, sendMarketingEmail } from "@/lib/marketing-send";
import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

function revalidateMarketing(extra?: string) {
  revalidatePath("/marketing");
  revalidatePath("/marketing/templates");
  revalidatePath("/marketing/campaigns");
  revalidatePath("/marketing/lists");
  revalidatePath("/marketing/subscribers");
  revalidatePath("/email");
  revalidatePath("/email/lists");
  revalidatePath("/email/templates");
  revalidatePath("/properties");
  if (extra) revalidatePath(extra);
}

function setupError(error: { code?: string; message?: string } | null) {
  if (isMissingMarketingRelation(error)) throw new Error(MARKETING_SETUP_MESSAGE);
  if (error) throw new Error(error.message);
}

function readName(value: FormDataEntryValue | string | null | undefined, max: number, label: string) {
  const name = String(value ?? "").trim();
  if (!name) throw new Error(`${label} is required.`);
  if (name.length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
  return name;
}

async function requireEmailReady() {
  const workspace = await getEmailWorkspace();
  if (!workspace.ready) throw new Error(MARKETING_EMAIL_SETUP_MESSAGE);
  return workspace;
}

async function ensureList(name: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: lists, error } = await supabase.from("email_lists").select("id, name").eq("user_id", user.id);
  setupError(error);
  const match = (lists ?? []).find((list) => String(list.name).toLowerCase() === name.toLowerCase());
  if (match) return String(match.id);
  const { data, error: insertError } = await supabase
    .from("email_lists")
    .insert({ user_id: user.id, name })
    .select("id")
    .single();
  setupError(insertError);
  return String(data?.id);
}

async function ensureSubscriber(name: string, email: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const normalized = normalizeEmail(email);
  const { data: rows, error } = await supabase
    .from("email_subscribers")
    .select("id, email")
    .eq("user_id", user.id);
  setupError(error);
  const match = (rows ?? []).find((row) => normalizeEmail(String(row.email)) === normalized);
  if (match) return String(match.id);

  const { data, error: insertError } = await supabase
    .from("email_subscribers")
    .insert({
      user_id: user.id,
      name,
      email: normalized,
      status: "subscribed",
    })
    .select("id")
    .single();
  setupError(insertError);
  return String(data?.id);
}

async function addListMember(listId: string, subscriberId: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("email_list_members").upsert(
    {
      list_id: listId,
      subscriber_id: subscriberId,
      user_id: user.id,
    },
    { onConflict: "list_id,subscriber_id" },
  );
  if (error && !/duplicate|unique/i.test(error.message)) setupError(error);
}

export async function syncMarketingAudienceFromCrm() {
  await requireEmailReady();
  const contacts = await listContacts();
  const soiListId = await ensureList(MARKETING_LIST_SOI);
  const pastListId = await ensureList(MARKETING_LIST_PAST_CLIENTS);

  for (const contact of contacts) {
    const email = contact.email && isValidEmail(contact.email) ? contact.email : contact.email_2;
    if (!email || !isValidEmail(email)) continue;
    const types = contact.types ?? [];
    const isSoi = contact.status === "SOI" || types.includes("SOI");
    const isPastClient = contact.status === "Past Clients" || types.includes("Past Client");
    if (!isSoi && !isPastClient) continue;
    const subscriberId = await ensureSubscriber(contact.name, email);
    if (isSoi) await addListMember(soiListId, subscriberId);
    if (isPastClient) await addListMember(pastListId, subscriberId);
  }

  revalidateMarketing();
  return { soiListId, pastListId };
}

export async function ensureDefaultMarketingTemplates() {
  const workspace = await getEmailWorkspace();
  if (!workspace.ready) return;
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error: readError } = await supabase
    .from("email_templates")
    .select("category")
    .eq("user_id", user.id);
  if (readError && /category/i.test(readError.message)) return;
  if (isMissingMarketingRelation(readError)) return;
  if (readError) throw new Error(readError.message);

  const existing = new Set(
    (data ?? [])
      .map((row) => (typeof row.category === "string" ? row.category : ""))
      .filter((category): category is EmailTemplateCategory => isMarketingCategory(category)),
  );
  const missing = EMAIL_TEMPLATE_CATEGORIES.filter((category) => !existing.has(category));
  if (missing.length === 0) return;

  const { error } = await supabase.from("email_templates").insert(
    missing.map((category) => ({
      user_id: user.id,
      name: category,
      category,
      subject: starterSubject(category),
      blocks: starterTemplateBlocks(category),
    })),
  );
  if (error && /category/i.test(error.message)) return;
  if (error && !isMissingMarketingRelation(error)) throw new Error(error.message);
}

export async function createMarketingTemplate(formData: FormData) {
  await requireEmailReady();
  const user = await requireUser();
  const supabase = await createClient();
  const categoryRaw = String(formData.get("category") ?? "Just Listed");
  const category = isMarketingCategory(categoryRaw) ? categoryRaw : "Just Listed";
  const name = readName(formData.get("name") || category, 120, "Template name");
  const { data, error } = await supabase
    .from("email_templates")
    .insert({
      user_id: user.id,
      name,
      category,
      subject: starterSubject(category),
      blocks: starterTemplateBlocks(category),
    })
    .select("id")
    .single();
  setupError(error);
  revalidateMarketing();
  redirect(`/marketing/templates/${data?.id}`);
}

export async function duplicateMarketingTemplate(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const template = await getEmailTemplate(id);
  if (!template) throw new Error("Template not found.");
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("email_templates")
    .insert({
      user_id: user.id,
      name: `${template.name} copy`.slice(0, 120),
      category: template.category,
      subject: template.subject,
      blocks: template.blocks,
    })
    .select("id")
    .single();
  setupError(error);
  revalidateMarketing();
  redirect(`/marketing/templates/${data?.id}`);
}

export async function deleteMarketingTemplate(formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  const { error } = await supabase.from("email_templates").delete().eq("id", id).eq("user_id", user.id);
  setupError(error);
  revalidateMarketing();
  redirect("/marketing/templates");
}

async function resolveAudienceSubscribers(audience: MarketingAudience) {
  const workspace = await requireEmailReady();
  const selected = new Map<string, (typeof workspace.subscribers)[number]>();
  for (const subscriber of workspace.subscribers) {
    if (audience.listIds.some((listId) => subscriber.list_ids.includes(listId))) {
      selected.set(subscriber.id, subscriber);
    }
    if (audience.tagIds.some((tagId) => subscriber.tags.some((tag) => tag.id === tagId))) {
      selected.set(subscriber.id, subscriber);
    }
  }
  return [...selected.values()];
}

async function propertyOption(propertyId: string | null) {
  if (!propertyId) return null;
  const properties = await listEmailPropertyOptions();
  return properties.find((property) => property.id === propertyId) ?? null;
}

async function deliverCampaign(campaignId: string, origin?: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const campaign = await getMarketingCampaign(campaignId);
  if (!campaign) throw new Error("Campaign not found.");

  const subscribers = await resolveAudienceSubscribers(campaign.audience);
  const property = await propertyOption(campaign.property_id);
  let sent = 0;
  let skipped = 0;
  let lastError: string | null = null;

  await supabase
    .from("marketing_campaigns")
    .update({
      status: "sending",
      recipient_count: subscribers.length,
      updated_at: new Date().toISOString(),
    })
    .eq("id", campaignId)
    .eq("user_id", user.id);

  for (const subscriber of subscribers) {
    const to = subscriberEmail(subscriber);
    if (!to) {
      skipped += 1;
      continue;
    }
    const rendered = renderCampaignEmail({
      subject: campaign.subject,
      blocks: campaign.blocks,
      subscriberName: subscriber.name,
      property,
      origin,
    });
    const result = await sendMarketingEmail({
      to,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });
    if (result.sent) sent += 1;
    else {
      skipped += 1;
      lastError = result.reason;
    }
  }

  const status: MarketingCampaignStatus = sent === 0 ? "failed" : skipped > 0 ? "partial" : "sent";
  const { error } = await supabase
    .from("marketing_campaigns")
    .update({
      status,
      sent_at: new Date().toISOString(),
      recipient_count: subscribers.length,
      sent_count: sent,
      skipped_count: skipped,
      last_error: lastError,
      updated_at: new Date().toISOString(),
    })
    .eq("id", campaignId)
    .eq("user_id", user.id);
  setupError(error);
  return { status, sent, skipped, recipientCount: subscribers.length };
}

export async function processDueMarketingCampaigns(origin?: string) {
  if (!marketingEmailConfigured()) return;
  const user = await requireUser();
  const supabase = await createClient();
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("marketing_campaigns")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "scheduled")
    .lte("scheduled_at", now);
  if (isMissingMarketingRelation(error) || error || !data?.length) return;
  for (const row of data) {
    await deliverCampaign(String(row.id), origin);
  }
}

type CampaignInput = {
  name: string;
  templateId: string;
  propertyId: string | null;
  audience: MarketingAudience;
  scheduledAt: string | null;
  sendNow: boolean;
  origin?: string;
};

async function insertCampaign(input: CampaignInput, status: MarketingCampaignStatus) {
  const user = await requireUser();
  const template = await getEmailTemplate(input.templateId);
  if (!template) throw new Error("Choose a template.");
  const audience = normalizeAudience(input.audience);
  if (audienceIsEmpty(audience)) throw new Error("Select at least one email list or tag.");
  const subscribers = await resolveAudienceSubscribers(audience);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("marketing_campaigns")
    .insert({
      user_id: user.id,
      name: readName(input.name || template.name, 120, "Campaign name"),
      template_id: template.id,
      property_id: input.propertyId,
      subject: template.subject,
      blocks: template.blocks,
      status,
      audience,
      scheduled_at: input.scheduledAt,
      recipient_count: subscribers.length,
    })
    .select("id")
    .single();
  setupError(error);
  if (!data?.id) throw new Error("Could not save the campaign.");
  return { id: String(data.id), recipientCount: subscribers.length };
}

export async function saveMarketingCampaign(input: CampaignInput) {
  await ensureDefaultMarketingTemplates();
  const providerReady = marketingEmailConfigured();
  const scheduledAt = input.scheduledAt ? new Date(input.scheduledAt).toISOString() : null;
  if (input.scheduledAt && Number.isNaN(Date.parse(input.scheduledAt))) {
    throw new Error("Enter a valid schedule time.");
  }

  if (input.sendNow) {
    const saved = await insertCampaign({ ...input, scheduledAt: null }, providerReady ? "sending" : "queued");
    if (!providerReady) {
      revalidateMarketing(`/marketing/campaigns/${saved.id}`);
      return {
        id: saved.id,
        status: "queued" as const,
        sent: 0,
        skipped: 0,
        recipientCount: saved.recipientCount,
        providerReady: false,
        message: MARKETING_PROVIDER_MESSAGE,
      };
    }
    const result = await deliverCampaign(saved.id, input.origin);
    revalidateMarketing(`/marketing/campaigns/${saved.id}`);
    return {
      id: saved.id,
      ...result,
      providerReady: true,
      message: result.status === "sent" ? "Campaign sent." : "Campaign finished with some skipped recipients.",
    };
  }

  if (scheduledAt) {
    const saved = await insertCampaign({ ...input, scheduledAt }, "scheduled");
    revalidateMarketing(`/marketing/campaigns/${saved.id}`);
    return {
      id: saved.id,
      status: "scheduled" as const,
      sent: 0,
      skipped: 0,
      recipientCount: saved.recipientCount,
      providerReady,
      message: providerReady ? "Campaign scheduled." : `Campaign scheduled. ${MARKETING_PROVIDER_MESSAGE}`,
    };
  }

  const saved = await insertCampaign({ ...input, scheduledAt: null }, "draft");
  revalidateMarketing(`/marketing/campaigns/${saved.id}`);
  return {
    id: saved.id,
    status: "draft" as const,
    sent: 0,
    skipped: 0,
    recipientCount: saved.recipientCount,
    providerReady,
    message: "Campaign saved as a draft.",
  };
}

export async function createCampaignFromForm(formData: FormData) {
  const templateId = String(formData.get("template_id") ?? "");
  const propertyId = String(formData.get("property_id") ?? "") || null;
  const name = String(formData.get("name") ?? "");
  const listIds = formData.getAll("list_ids").map(String);
  const tagIds = formData.getAll("tag_ids").map(String);
  const intent = String(formData.get("intent") ?? "draft");
  const scheduledRaw = String(formData.get("scheduled_at") ?? "").trim();
  const origin = String(formData.get("origin") ?? "") || undefined;
  if (intent === "schedule" && !scheduledRaw) {
    throw new Error("Choose a schedule time.");
  }
  const result = await saveMarketingCampaign({
    name,
    templateId,
    propertyId,
    audience: { listIds, tagIds },
    scheduledAt: intent === "schedule" ? scheduledRaw : null,
    sendNow: intent === "send",
    origin,
  });
  redirect(`/marketing/campaigns/${result.id}?notice=${encodeURIComponent(result.message)}`);
}

export async function marketThisListing(propertyId: string, origin?: string) {
  await ensureDefaultMarketingTemplates();
  const { soiListId, pastListId } = await syncMarketingAudienceFromCrm();
  const property = await getProperty(propertyId);
  if (!property) throw new Error("Property not found.");
  let template = (await getEmailWorkspace()).templates.find((item) => item.category === "Just Listed");
  if (!template) {
    await ensureDefaultMarketingTemplates();
    template = (await getEmailWorkspace()).templates.find((item) => item.category === "Just Listed");
  }
  if (!template) throw new Error("Just Listed template is missing.");

  return saveMarketingCampaign({
    name: `Market ${property.address}`.slice(0, 120),
    templateId: template.id,
    propertyId: property.id,
    audience: { listIds: [soiListId, pastListId], tagIds: [] },
    scheduledAt: null,
    sendNow: true,
    origin,
  });
}

export async function marketListingFromForm(formData: FormData) {
  const propertyId = String(formData.get("property_id") ?? "");
  const origin = String(formData.get("origin") ?? "") || undefined;
  const result = await marketThisListing(propertyId, origin);
  revalidateMarketing(`/properties/${propertyId}`);
  redirect(`/marketing/campaigns/${result.id}?notice=${encodeURIComponent(result.message)}`);
}

export async function deleteMarketingCampaign(formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  const { error } = await supabase.from("marketing_campaigns").delete().eq("id", id).eq("user_id", user.id);
  setupError(error);
  revalidateMarketing();
  redirect("/marketing");
}

export async function sendSavedCampaign(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const origin = String(formData.get("origin") ?? "") || undefined;
  const campaign = await getMarketingCampaign(id);
  if (!campaign) throw new Error("Campaign not found.");
  if (!marketingEmailConfigured()) {
    const user = await requireUser();
    const supabase = await createClient();
    const { error } = await supabase
      .from("marketing_campaigns")
      .update({
        status: campaign.status === "scheduled" ? "scheduled" : "queued",
        last_error: MARKETING_PROVIDER_MESSAGE,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", user.id);
    setupError(error);
    revalidateMarketing(`/marketing/campaigns/${id}`);
    redirect(`/marketing/campaigns/${id}?notice=${encodeURIComponent(MARKETING_PROVIDER_MESSAGE)}`);
  }
  await deliverCampaign(id, origin);
  revalidateMarketing(`/marketing/campaigns/${id}`);
  redirect(`/marketing/campaigns/${id}?notice=${encodeURIComponent("Campaign send finished.")}`);
}

export async function syncMarketingAudienceFromForm() {
  await syncMarketingAudienceFromCrm();
}
