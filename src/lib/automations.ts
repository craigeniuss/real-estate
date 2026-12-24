import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  emailProviderConfigured,
  emailProviderMissingReason,
  sendAutomationEmail,
  sendAutomationSms,
  smsProviderConfigured,
  smsProviderMissingReason,
} from "@/lib/send-message";
import { normalizeContact } from "@/lib/contact-crm";
import type { Contact, Property } from "@/lib/types";
import { todayIso } from "@/lib/utils";

export type AutomationKind = "morning_digest" | "website_lead_reply";
export type SequenceTrigger = "days_after_closing" | "home_anniversary";
export type AutomationLogStatus = "sent" | "skipped" | "needs_provider" | "failed" | "logged";
export type AutomationChannel = "email" | "sms" | "digest" | "in_app";

export type Automation = {
  id: string;
  user_id: string;
  kind: AutomationKind;
  enabled: boolean;
  send_email: boolean;
  send_sms: boolean;
  digest_hour: number;
  email_subject: string;
  email_body: string;
  sms_body: string;
  last_run_on: string | null;
  last_digest: string | null;
};

export type AutomationSequence = {
  id: string;
  user_id: string;
  name: string;
  enabled: boolean;
  trigger_kind: SequenceTrigger;
  delay_days: number;
  send_email: boolean;
  send_sms: boolean;
  email_subject: string;
  email_body: string;
  sms_body: string;
};

export type ContactAutomationFacts = {
  contact_id: string;
  user_id: string;
  closing_date: string | null;
  home_anniversary: string | null;
  recruiting: boolean;
  website_lead_at: string | null;
};

export type AutomationLog = {
  id: string;
  user_id: string;
  contact_id: string | null;
  automation_kind: string;
  sequence_id: string | null;
  channel: AutomationChannel;
  status: AutomationLogStatus;
  detail: string | null;
  message_preview: string | null;
  occurrence_on: string | null;
  created_at: string;
};

export type DigestItem = {
  id: string;
  href: string;
  label: string;
  detail: string;
};

export type MorningDigest = {
  generated_on: string;
  new_leads: DigestItem[];
  follow_ups: DigestItem[];
  listings: DigestItem[];
  recruiting: DigestItem[];
  text: string;
};

export type AutomationsPageData = {
  ready: boolean;
  emailReady: boolean;
  smsReady: boolean;
  emailNotice: string | null;
  smsNotice: string | null;
  digest: Automation | null;
  leadReply: Automation | null;
  sequences: AutomationSequence[];
  preview: MorningDigest | null;
  logs: AutomationLog[];
};

const DEFAULT_DIGEST_SUBJECT = "Morning summary";
const DEFAULT_LEAD_SUBJECT = "Thanks for reaching out";
const DEFAULT_LEAD_BODY =
  "Hi {{first_name}},\n\nThanks for your interest in {{address}}. I received your request and will follow up shortly.\n\n{{agent_name}}";
const DEFAULT_LEAD_SMS =
  "Hi {{first_name}}, thanks for asking about {{address}}. I will follow up shortly.";
const DEFAULT_REFERRAL_SUBJECT = "A quick favor";
const DEFAULT_REFERRAL_BODY =
  "Hi {{first_name}},\n\nIt has been 30 days since we closed. If you know anyone thinking about buying or selling, I would be grateful for an introduction.\n\n{{agent_name}}";
const DEFAULT_ANNIVERSARY_SUBJECT = "Happy home anniversary";
const DEFAULT_ANNIVERSARY_BODY =
  "Hi {{first_name}},\n\nHappy home anniversary. Here is a short market update: inventory and pricing in your area keep moving, and I am glad to walk through what that means for your home.\n\n{{agent_name}}";

function isMissingRelation(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42P01" ||
    error.code === "PGRST202" ||
    error.code === "PGRST205" ||
    /does not exist|schema cache|could not find the table|could not find the function/i.test(message)
  );
}

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

export function fillTemplate(
  template: string,
  values: { name?: string | null; address?: string | null; agentName?: string | null },
) {
  const name = values.name?.trim() || "there";
  return template
    .replaceAll("{{first_name}}", firstName(name))
    .replaceAll("{{name}}", name)
    .replaceAll("{{address}}", values.address?.trim() || "the property")
    .replaceAll("{{agent_name}}", values.agentName?.trim() || "Your agent");
}

function addDays(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function monthDay(iso: string | null) {
  if (!iso || iso.length < 10) return null;
  return iso.slice(5, 10);
}

function digestText(digest: MorningDigest) {
  const section = (title: string, items: DigestItem[]) => {
    if (items.length === 0) return `${title}\n- None`;
    return `${title}\n${items.map((item) => `- ${item.label}: ${item.detail}`).join("\n")}`;
  };
  return [
    `Morning summary for ${digest.generated_on}`,
    "",
    section("New leads", digest.new_leads),
    "",
    section("Follow-ups due today", digest.follow_ups),
    "",
    section("Listings needing attention", digest.listings),
    "",
    section("Recruiting prospects to contact", digest.recruiting),
  ].join("\n");
}

export async function automationsReady() {
  if (!isSupabaseConfigured()) return false;
  const supabase = await createClient();
  const { error } = await supabase.from("automations").select("id").limit(1);
  return !isMissingRelation(error);
}

async function ensureDefaults(userId: string) {
  const supabase = await createClient();
  const { data: existing, error } = await supabase
    .from("automations")
    .select("kind")
    .eq("user_id", userId);
  if (error) throw new Error(error.message);
  const kinds = new Set((existing ?? []).map((row) => row.kind as string));

  if (!kinds.has("morning_digest")) {
    const { error: insertError } = await supabase.from("automations").insert({
      user_id: userId,
      kind: "morning_digest",
      enabled: false,
      send_email: false,
      send_sms: false,
      digest_hour: 7,
      email_subject: DEFAULT_DIGEST_SUBJECT,
      email_body: "",
      sms_body: "",
    });
    if (insertError && insertError.code !== "23505") throw new Error(insertError.message);
  }

  if (!kinds.has("website_lead_reply")) {
    const { error: insertError } = await supabase.from("automations").insert({
      user_id: userId,
      kind: "website_lead_reply",
      enabled: false,
      send_email: true,
      send_sms: false,
      email_subject: DEFAULT_LEAD_SUBJECT,
      email_body: DEFAULT_LEAD_BODY,
      sms_body: DEFAULT_LEAD_SMS,
    });
    if (insertError && insertError.code !== "23505") throw new Error(insertError.message);
  }

  const { data: sequences, error: sequenceError } = await supabase
    .from("automation_sequences")
    .select("id, trigger_kind, delay_days")
    .eq("user_id", userId);
  if (sequenceError) throw new Error(sequenceError.message);
  const hasReferral = (sequences ?? []).some(
    (row) => row.trigger_kind === "days_after_closing" && Number(row.delay_days) === 30,
  );
  const hasAnniversary = (sequences ?? []).some((row) => row.trigger_kind === "home_anniversary");

  if (!hasReferral) {
    const { error: insertError } = await supabase.from("automation_sequences").insert({
      user_id: userId,
      name: "30 days after closing: referral ask",
      enabled: false,
      trigger_kind: "days_after_closing",
      delay_days: 30,
      send_email: true,
      send_sms: false,
      email_subject: DEFAULT_REFERRAL_SUBJECT,
      email_body: DEFAULT_REFERRAL_BODY,
      sms_body: "",
    });
    if (insertError) throw new Error(insertError.message);
  }

  if (!hasAnniversary) {
    const { error: insertError } = await supabase.from("automation_sequences").insert({
      user_id: userId,
      name: "Home anniversary: market update email",
      enabled: false,
      trigger_kind: "home_anniversary",
      delay_days: 0,
      send_email: true,
      send_sms: false,
      email_subject: DEFAULT_ANNIVERSARY_SUBJECT,
      email_body: DEFAULT_ANNIVERSARY_BODY,
      sms_body: "",
    });
    if (insertError) throw new Error(insertError.message);
  }
}

export async function listAutomations(): Promise<Automation[]> {
  const user = await requireUser();
  await ensureDefaults(user.id);
  const supabase = await createClient();
  const { data, error } = await supabase.from("automations").select("*").eq("user_id", user.id);
  if (error) throw new Error(error.message);
  return (data ?? []) as Automation[];
}

export async function listSequences(): Promise<AutomationSequence[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("automation_sequences")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as AutomationSequence[];
}

export async function listAutomationLogs(contactId?: string, limit = 20): Promise<AutomationLog[]> {
  const user = await requireUser();
  const supabase = await createClient();
  let query = supabase
    .from("automation_logs")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (contactId) query = query.eq("contact_id", contactId);
  const { data, error } = await query;
  if (isMissingRelation(error)) return [];
  if (error) throw new Error(error.message);
  return (data ?? []) as AutomationLog[];
}

export async function getContactAutomationFacts(
  contactId: string,
): Promise<ContactAutomationFacts | null> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contact_automation_facts")
    .select("*")
    .eq("contact_id", contactId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (isMissingRelation(error)) return null;
  if (error) throw new Error(error.message);
  return (data as ContactAutomationFacts | null) ?? null;
}

export async function listContactAutomationFacts(): Promise<ContactAutomationFacts[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contact_automation_facts")
    .select("*")
    .eq("user_id", user.id);
  if (isMissingRelation(error)) return [];
  if (error) throw new Error(error.message);
  return (data ?? []) as ContactAutomationFacts[];
}

async function loadContactsAndProperties() {
  const user = await requireUser();
  const supabase = await createClient();
  const [{ data: contacts, error: contactError }, { data: properties, error: propertyError }] =
    await Promise.all([
      supabase.from("contacts").select("*").eq("user_id", user.id).is("archived_at", null),
      supabase.from("properties").select("*").eq("user_id", user.id).is("archived_at", null),
    ]);
  if (contactError) throw new Error(contactError.message);
  if (propertyError) throw new Error(propertyError.message);
  return {
    contacts: ((contacts ?? []) as Contact[]).map((contact) => normalizeContact(contact)),
    properties: (properties ?? []) as Property[],
  };
}

export async function buildMorningDigest(): Promise<MorningDigest> {
  const today = todayIso();
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [{ contacts, properties }, facts] = await Promise.all([
    loadContactsAndProperties(),
    listContactAutomationFacts(),
  ]);
  const factsByContact = new Map(facts.map((row) => [row.contact_id, row]));

  const newLeads = contacts
    .filter((contact) => {
      const leadAt = factsByContact.get(contact.id)?.website_lead_at;
      return Boolean(leadAt && leadAt >= yesterday);
    })
    .map((contact) => ({
      id: contact.id,
      href: `/contacts/${contact.id}`,
      label: contact.name,
      detail: contact.email || contact.phone || "Website lead",
    }));

  const followUps = contacts
    .filter((contact) => contact.follow_up_date === today)
    .map((contact) => ({
      id: contact.id,
      href: `/contacts/${contact.id}`,
      label: contact.name,
      detail: contact.status,
    }));

  const listings = properties
    .filter((property) => listingNeedsAttention(property, today))
    .map((property) => ({
      id: property.id,
      href: `/properties/${property.id}`,
      label: property.address,
      detail: listingAttentionDetail(property, today),
    }));

  const recruiting = contacts
    .filter(
      (contact) =>
        contact.types.includes("Recruiting Prospect") ||
        Boolean(factsByContact.get(contact.id)?.recruiting),
    )
    .filter((contact) => !contact.follow_up_date || contact.follow_up_date <= today)
    .map((contact) => ({
      id: contact.id,
      href: `/contacts/${contact.id}`,
      label: contact.name,
      detail: contact.follow_up_date === today ? "Follow-up today" : "Recruiting prospect",
    }));

  const digest: MorningDigest = {
    generated_on: today,
    new_leads: newLeads,
    follow_ups: followUps,
    listings,
    recruiting,
    text: "",
  };
  digest.text = digestText(digest);
  return digest;
}

function listingNeedsAttention(property: Property, today: string) {
  const deadlines = [
    property.due_diligence_deadline,
    property.finance_deadline,
    property.appraisal_deadline,
    property.settlement_deadline,
    property.seller_disclosure_deadline,
    property.erts_bba_expiration,
  ].filter((value): value is string => Boolean(value));
  const soon = addDays(today, 7);
  if (deadlines.some((date) => date <= soon)) return true;
  if (["under contract", "closing"].includes(property.stage)) return true;
  if (["coming soon", "active", "negotiation"].includes(property.stage) && !property.public_visible) {
    return true;
  }
  return false;
}

function listingAttentionDetail(property: Property, today: string) {
  const deadlines = [
    ["Due diligence", property.due_diligence_deadline],
    ["Finance", property.finance_deadline],
    ["Appraisal", property.appraisal_deadline],
    ["Settlement", property.settlement_deadline],
  ] as const;
  const soon = addDays(today, 7);
  const hit = deadlines.find(([, date]) => date && date <= soon);
  if (hit?.[1]) {
    return hit[1] < today ? `${hit[0]} overdue` : `${hit[0]} coming up`;
  }
  if (["under contract", "closing"].includes(property.stage)) return property.stage;
  if (!property.public_visible) return "Active listing is not public";
  return property.stage;
}

async function insertLog(row: {
  userId: string;
  contactId?: string | null;
  automationKind: string;
  sequenceId?: string | null;
  channel: AutomationChannel;
  status: AutomationLogStatus;
  detail?: string | null;
  messagePreview?: string | null;
  occurrenceOn?: string | null;
}) {
  const supabase = await createClient();
  const { error } = await supabase.from("automation_logs").insert({
    user_id: row.userId,
    contact_id: row.contactId ?? null,
    automation_kind: row.automationKind,
    sequence_id: row.sequenceId ?? null,
    channel: row.channel,
    status: row.status,
    detail: row.detail ?? null,
    message_preview: row.messagePreview ?? null,
    occurrence_on: row.occurrenceOn ?? null,
  });
  if (error && error.code !== "23505") throw new Error(error.message);
}

async function alreadyLogged(userId: string, contactId: string, sequenceId: string, occurrenceOn: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("automation_logs")
    .select("id")
    .eq("user_id", userId)
    .eq("contact_id", contactId)
    .eq("sequence_id", sequenceId)
    .eq("occurrence_on", occurrenceOn)
    .limit(1);
  return Boolean(data && data.length > 0);
}

async function deliverToContact(options: {
  userId: string;
  contact: Contact;
  address?: string | null;
  agentName?: string | null;
  automationKind: string;
  sequenceId?: string | null;
  sendEmail: boolean;
  sendSms: boolean;
  emailSubject: string;
  emailBody: string;
  smsBody: string;
  occurrenceOn: string;
}) {
  const values = {
    name: options.contact.name,
    address: options.address,
    agentName: options.agentName,
  };

  if (options.sendEmail) {
    const subject = fillTemplate(options.emailSubject, values);
    const text = fillTemplate(options.emailBody, values);
    const to = options.contact.email || options.contact.email_2 || "";
    const result = to
      ? await sendAutomationEmail({ to, subject, text })
      : { sent: false, status: "skipped" as const, reason: "This contact has no email address." };
    await insertLog({
      userId: options.userId,
      contactId: options.contact.id,
      automationKind: options.automationKind,
      sequenceId: options.sequenceId,
      channel: "email",
      status: result.status,
      detail: result.reason,
      messagePreview: `${subject}\n${text}`.slice(0, 500),
      occurrenceOn: options.occurrenceOn,
    });
  }

  if (options.sendSms) {
    const text = fillTemplate(options.smsBody || options.emailBody, values);
    const to = options.contact.phone || options.contact.phone_2 || "";
    const result = to
      ? await sendAutomationSms({ to, text })
      : { sent: false, status: "skipped" as const, reason: "This contact has no phone number." };
    await insertLog({
      userId: options.userId,
      contactId: options.contact.id,
      automationKind: options.automationKind,
      sequenceId: options.sequenceId,
      channel: "sms",
      status: result.status,
      detail: result.reason,
      messagePreview: text.slice(0, 500),
      occurrenceOn: options.occurrenceOn,
    });
  }
}

export async function runDueAutomations(options?: { forceDigest?: boolean }) {
  const user = await requireUser();
  if (!(await automationsReady())) return { ran: false as const };
  await ensureDefaults(user.id);

  const supabase = await createClient();
  const today = todayIso();
  const hour = new Date().getUTCHours();
  const [{ data: automations }, { data: sequences }, { data: profile }] = await Promise.all([
    supabase.from("automations").select("*").eq("user_id", user.id),
    supabase.from("automation_sequences").select("*").eq("user_id", user.id),
    supabase.from("profiles").select("name").eq("id", user.id).maybeSingle(),
  ]);

  const digest = ((automations ?? []) as Automation[]).find((row) => row.kind === "morning_digest");
  if (digest && (options?.forceDigest || (digest.enabled && digest.last_run_on !== today && hour >= digest.digest_hour))) {
    const preview = await buildMorningDigest();
    await supabase
      .from("automations")
      .update({ last_run_on: today, last_digest: preview.text })
      .eq("id", digest.id)
      .eq("user_id", user.id);
    await supabase.from("notifications").insert({
      user_id: user.id,
      kind: "digest",
      title: "Morning summary",
      body: `${preview.new_leads.length} new leads · ${preview.follow_ups.length} follow-ups · ${preview.listings.length} listings · ${preview.recruiting.length} recruiting`,
      href: "/automations",
    });
    await insertLog({
      userId: user.id,
      automationKind: "morning_digest",
      channel: "digest",
      status: "logged",
      detail: "Morning summary prepared for Grokbot and the Automations page.",
      messagePreview: preview.text.slice(0, 500),
      occurrenceOn: today,
    });
  }

  const { contacts } = await loadContactsAndProperties();
  const facts = await listContactAutomationFacts();
  const factsByContact = new Map(facts.map((row) => [row.contact_id, row]));
  const agentName = (profile?.name as string | null) ?? null;

  for (const sequence of (sequences ?? []) as AutomationSequence[]) {
    if (!sequence.enabled) continue;
    for (const contact of contacts) {
      const fact = factsByContact.get(contact.id);
      const anniversary = contact.home_anniversary || fact?.home_anniversary || null;
      const due =
        sequence.trigger_kind === "days_after_closing"
          ? Boolean(fact?.closing_date && addDays(fact.closing_date, sequence.delay_days) === today)
          : monthDay(anniversary) === monthDay(today);
      if (!due) continue;
      if (await alreadyLogged(user.id, contact.id, sequence.id, today)) continue;
      await deliverToContact({
        userId: user.id,
        contact,
        agentName,
        automationKind: "sequence",
        sequenceId: sequence.id,
        sendEmail: sequence.send_email,
        sendSms: sequence.send_sms,
        emailSubject: sequence.email_subject,
        emailBody: sequence.email_body,
        smsBody: sequence.sms_body,
        occurrenceOn: today,
      });
    }
  }

  return { ran: true as const };
}

export async function getAutomationsPageData(): Promise<AutomationsPageData> {
  const emailReady = emailProviderConfigured();
  const smsReady = smsProviderConfigured();
  const empty: AutomationsPageData = {
    ready: false,
    emailReady,
    smsReady,
    emailNotice: emailReady ? null : emailProviderMissingReason(),
    smsNotice: smsReady ? null : smsProviderMissingReason(),
    digest: null,
    leadReply: null,
    sequences: [],
    preview: null,
    logs: [],
  };

  if (!isSupabaseConfigured()) return empty;
  try {
    if (!(await automationsReady())) return empty;
    await runDueAutomations();
    const [automations, sequences, preview, logs] = await Promise.all([
      listAutomations(),
      listSequences(),
      buildMorningDigest(),
      listAutomationLogs(undefined, 12),
    ]);
    return {
      ready: true,
      emailReady,
      smsReady,
      emailNotice: emailReady ? null : emailProviderMissingReason(),
      smsNotice: smsReady ? null : smsProviderMissingReason(),
      digest: automations.find((row) => row.kind === "morning_digest") ?? null,
      leadReply: automations.find((row) => row.kind === "website_lead_reply") ?? null,
      sequences,
      preview,
      logs,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (isMissingRelation({ message })) return empty;
    throw error;
  }
}

export async function runWebsiteLeadReply(slug: string, contactId: string) {
  if (!isSupabaseConfigured() || !slug || !contactId) return;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("website_lead_reply_context", {
    p_slug: slug,
    p_contact_id: contactId,
  });
  if (error || !data) return;

  const context = data as {
    contact_name: string;
    contact_email: string | null;
    contact_phone: string | null;
    listing_address: string;
    agent_name: string | null;
    enabled: boolean;
    send_email: boolean;
    send_sms: boolean;
    email_subject: string;
    email_body: string;
    sms_body: string;
  };
  if (!context.enabled) return;

  const values = {
    name: context.contact_name,
    address: context.listing_address,
    agentName: context.agent_name,
  };

  if (context.send_email) {
    const subject = fillTemplate(context.email_subject || DEFAULT_LEAD_SUBJECT, values);
    const text = fillTemplate(context.email_body || DEFAULT_LEAD_BODY, values);
    const result = context.contact_email
      ? await sendAutomationEmail({ to: context.contact_email, subject, text })
      : { sent: false, status: "skipped" as const, reason: "This contact has no email address." };
    await supabase.rpc("log_website_lead_automation", {
      p_slug: slug,
      p_contact_id: contactId,
      p_channel: "email",
      p_status: result.status,
      p_detail: result.reason,
      p_message_preview: `${subject}\n${text}`.slice(0, 500),
    });
  }

  if (context.send_sms) {
    const text = fillTemplate(context.sms_body || DEFAULT_LEAD_SMS, values);
    const result = context.contact_phone
      ? await sendAutomationSms({ to: context.contact_phone, text })
      : { sent: false, status: "skipped" as const, reason: "This contact has no phone number." };
    await supabase.rpc("log_website_lead_automation", {
      p_slug: slug,
      p_contact_id: contactId,
      p_channel: "sms",
      p_status: result.status,
      p_detail: result.reason,
      p_message_preview: text.slice(0, 500),
    });
  }
}
