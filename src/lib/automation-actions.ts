"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { normalizeContactTypes } from "@/lib/contact-crm";
import { runDueAutomations, type SequenceTrigger } from "@/lib/automations";

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function checked(formData: FormData, key: string) {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

function revalidateAutomations(contactId?: string) {
  revalidatePath("/automations");
  revalidatePath("/dashboard");
  revalidatePath("/notifications");
  if (contactId) revalidatePath(`/contacts/${contactId}`);
}

export async function saveAutomation(formData: FormData) {
  const user = await requireUser();
  const kind = text(formData, "kind");
  if (kind !== "morning_digest" && kind !== "website_lead_reply") {
    throw new Error("Unknown automation.");
  }
  const digestHour = Number(text(formData, "digest_hour") || "7");
  const supabase = await createClient();
  const { error } = await supabase
    .from("automations")
    .update({
      enabled: checked(formData, "enabled"),
      send_email: kind === "website_lead_reply" ? checked(formData, "send_email") : false,
      send_sms: kind === "website_lead_reply" ? checked(formData, "send_sms") : false,
      digest_hour: Number.isFinite(digestHour) ? Math.min(23, Math.max(0, digestHour)) : 7,
      email_subject: text(formData, "email_subject"),
      email_body: text(formData, "email_body"),
      sms_body: text(formData, "sms_body"),
    })
    .eq("user_id", user.id)
    .eq("kind", kind);
  if (error) throw new Error(error.message);
  revalidateAutomations();
  redirect("/automations?saved=1");
}

export async function saveSequence(formData: FormData) {
  const user = await requireUser();
  const id = text(formData, "id");
  const name = text(formData, "name");
  const trigger = text(formData, "trigger_kind") as SequenceTrigger;
  const delayDays = Number(text(formData, "delay_days") || "0");
  if (!name) throw new Error("Name this sequence.");
  if (trigger !== "days_after_closing" && trigger !== "home_anniversary") {
    throw new Error("Choose when this sequence should run.");
  }
  const supabase = await createClient();
  const payload = {
    name,
    enabled: checked(formData, "enabled"),
    trigger_kind: trigger,
    delay_days: Number.isFinite(delayDays) ? Math.min(3650, Math.max(0, delayDays)) : 0,
    send_email: checked(formData, "send_email"),
    send_sms: checked(formData, "send_sms"),
    email_subject: text(formData, "email_subject"),
    email_body: text(formData, "email_body"),
    sms_body: text(formData, "sms_body"),
  };
  if (id) {
    const { error } = await supabase
      .from("automation_sequences")
      .update(payload)
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from("automation_sequences").insert({
      ...payload,
      user_id: user.id,
    });
    if (error) throw new Error(error.message);
  }
  revalidateAutomations();
  redirect("/automations?saved=1");
}

export async function runMorningDigestNow() {
  await requireUser();
  await runDueAutomations({ forceDigest: true });
  revalidateAutomations();
  redirect("/automations?saved=1");
}

export async function saveContactAutomationFacts(contactId: string, formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: contact } = await supabase
    .from("contacts")
    .select("id")
    .eq("id", contactId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!contact) throw new Error("Contact not found.");

  const closing = text(formData, "closing_date") || null;
  const anniversary = text(formData, "home_anniversary") || null;
  const recruiting = checked(formData, "recruiting");
  const { error } = await supabase.from("contact_automation_facts").upsert({
    contact_id: contactId,
    user_id: user.id,
    closing_date: closing,
    home_anniversary: anniversary,
    recruiting,
  });
  if (error) throw new Error(error.message);

  const { data: crmContact, error: crmReadError } = await supabase
    .from("contacts")
    .select("types")
    .eq("id", contactId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!crmReadError && crmContact) {
    const types = normalizeContactTypes(crmContact.types);
    const nextTypes = recruiting
      ? normalizeContactTypes([...types, "Recruiting Prospect"])
      : types.filter((type) => type !== "Recruiting Prospect");
    const { error: contactError } = await supabase
      .from("contacts")
      .update({
        home_anniversary: anniversary,
        types: nextTypes,
      })
      .eq("id", contactId)
      .eq("user_id", user.id);
    if (contactError && !/home_anniversary|types|column/i.test(contactError.message)) {
      throw new Error(contactError.message);
    }
  }

  revalidateAutomations(contactId);
}
