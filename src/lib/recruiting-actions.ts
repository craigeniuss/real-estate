"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { RECRUITING_PROSPECT_TYPE, isRecruitingStage } from "@/lib/recruiting";
import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { displayPhone, normalizePhone } from "@/lib/phone";
import { emailProviderConfigured, sendLeadEmail } from "@/lib/notify-agent";
import { isValidEmail, normalizeEmail } from "@/lib/email";
import { normalizeContactTypes } from "@/lib/contact-crm";
import {
  applyRecruitingMergeTags,
  recruitingMergeContext,
} from "@/lib/recruiting";
import { getProfile } from "@/lib/data";
import type { RecruitingEmailTemplate } from "@/lib/types";

function emptyToNull(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  return text ? text : null;
}

function formatStoredPhone(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const normalized = normalizePhone(text);
  return normalized ? displayPhone(normalized) : text;
}

function revalidateRecruiting(contactId?: string) {
  revalidatePath("/recruiting/pipeline");
  revalidatePath("/contacts");
  revalidatePath("/dashboard");
  revalidatePath("/automations");
  revalidatePath("/notifications");
  if (contactId) revalidatePath(`/contacts/${contactId}`);
}

export async function createRecruitingProspect(formData: FormData) {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Name is required.");
  const phone = formatStoredPhone(formData.get("phone"));
  const emailRaw = emptyToNull(formData.get("email"));
  const email = emailRaw ? normalizeEmail(emailRaw) : null;
  if (email && !isValidEmail(email)) throw new Error("Enter a valid email.");
  if (!phone && !email) throw new Error("Enter a phone number or an email.");

  const supabase = await createClient();
  const { data: contact, error } = await supabase
    .from("contacts")
    .insert({
      user_id: user.id,
      name,
      status: "A",
      types: normalizeContactTypes([RECRUITING_PROSPECT_TYPE]),
      last_touch: new Date().toISOString().slice(0, 10),
      phone,
      email,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  const { error: prospectError } = await supabase.from("recruiting_prospects").insert({
    user_id: user.id,
    contact_id: contact.id,
    stage: "New",
    license_status: emptyToNull(formData.get("license_status")),
    experience: emptyToNull(formData.get("experience")),
    source: "manual",
  });
  if (prospectError) throw new Error(prospectError.message);

  const note = emptyToNull(formData.get("notes"));
  if (note) {
    const { error: noteError } = await supabase.from("contact_notes").insert({
      contact_id: contact.id,
      user_id: user.id,
      body: note,
    });
    if (noteError) throw new Error(noteError.message);
  }

  revalidateRecruiting(contact.id);
  redirect("/recruiting/pipeline");
}

export async function updateRecruitingStage(prospectId: string, formData: FormData) {
  const user = await requireUser();
  const stage = String(formData.get("stage") ?? "");
  if (!isRecruitingStage(stage)) throw new Error("Choose a recruiting stage.");
  const supabase = await createClient();
  const { data: prospect, error: loadError } = await supabase
    .from("recruiting_prospects")
    .select("id, contact_id")
    .eq("id", prospectId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (loadError) throw new Error(loadError.message);
  if (!prospect) throw new Error("Prospect not found.");

  const { error } = await supabase
    .from("recruiting_prospects")
    .update({ stage, updated_at: new Date().toISOString() })
    .eq("id", prospectId)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);

  revalidateRecruiting(prospect.contact_id as string);
}

export async function saveRecruitingTemplate(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const subject = String(formData.get("subject") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!name) throw new Error("Template name is required.");
  if (!subject) throw new Error("Subject is required.");
  if (!body) throw new Error("Body is required.");

  const supabase = await createClient();
  if (id) {
    const { error } = await supabase
      .from("recruiting_email_templates")
      .update({
        name,
        subject,
        body,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) throw new Error(error.message);
  } else {
    const slug = `custom-${crypto.randomUUID()}`;
    const { error } = await supabase.from("recruiting_email_templates").insert({
      user_id: user.id,
      slug,
      name,
      subject,
      body,
    });
    if (error) throw new Error(error.message);
  }
  revalidatePath("/recruiting/pipeline");
}

export async function deleteRecruitingTemplate(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) throw new Error("Template is required.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("recruiting_email_templates")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidatePath("/recruiting/pipeline");
}

export type RecruitingSendResult = {
  ok: boolean;
  sent: boolean;
  message: string;
  mailto: string | null;
  subject: string;
  body: string;
};

export async function sendRecruitingTemplate(
  _previous: RecruitingSendResult | null,
  formData: FormData,
): Promise<RecruitingSendResult> {
  const user = await requireUser();
  const templateId = String(formData.get("template_id") ?? "").trim();
  const prospectId = String(formData.get("prospect_id") ?? "").trim();
  const recruitingUrl = String(formData.get("recruiting_url") ?? "").trim() || "/recruiting";
  if (!templateId || !prospectId) {
    return {
      ok: false,
      sent: false,
      message: "Choose a prospect and a template.",
      mailto: null,
      subject: "",
      body: "",
    };
  }

  const supabase = await createClient();
  const [{ data: template, error: templateError }, { data: prospect, error: prospectError }] =
    await Promise.all([
      supabase
        .from("recruiting_email_templates")
        .select("*")
        .eq("id", templateId)
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("recruiting_prospects")
        .select("id, contact_id, stage")
        .eq("id", prospectId)
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);
  if (templateError) throw new Error(templateError.message);
  if (prospectError) throw new Error(prospectError.message);
  if (!template || !prospect) {
    return {
      ok: false,
      sent: false,
      message: "That template or prospect is no longer available.",
      mailto: null,
      subject: "",
      body: "",
    };
  }

  const { data: contact, error: contactError } = await supabase
    .from("contacts")
    .select("name, phone, email")
    .eq("id", prospect.contact_id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (contactError) throw new Error(contactError.message);
  if (!contact?.email) {
    return {
      ok: false,
      sent: false,
      message: "Add an email address on the contact before sending.",
      mailto: null,
      subject: "",
      body: "",
    };
  }

  const profile = await getProfile();
  const context = recruitingMergeContext({
    prospectName: contact.name as string,
    prospectPhone: contact.phone as string | null,
    prospectEmail: contact.email as string | null,
    stage: prospect.stage as string,
    agentName: profile?.name,
    brokerage: profile?.brokerage,
    recruitingUrl,
  });
  const row = template as RecruitingEmailTemplate;
  const subject = applyRecruitingMergeTags(row.subject, context);
  const body = applyRecruitingMergeTags(row.body, context);
  const mailto = `mailto:${encodeURIComponent(contact.email as string)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  if (emailProviderConfigured()) {
    const result = await sendLeadEmail({
      to: contact.email as string,
      subject,
      text: body,
    });
    if (result.sent) {
      await supabase.from("contact_notes").insert({
        contact_id: prospect.contact_id,
        user_id: user.id,
        body: `Sent recruiting email: ${row.name}`,
      });
      revalidateRecruiting(prospect.contact_id as string);
      return {
        ok: true,
        sent: true,
        message: "Recruiting email sent.",
        mailto,
        subject,
        body,
      };
    }
  }

  return {
    ok: true,
    sent: false,
    message:
      "Marketing Manager is not sending yet, and no email provider is configured. Copy the message or open it in your mail app.",
    mailto,
    subject,
    body,
  };
}
