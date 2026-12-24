import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_RECRUITING_TEMPLATES,
  isMissingRelation,
  isRecruitingStage,
  marketingBlocksFromRecruitingTemplate,
  type RecruitingStage,
} from "@/lib/recruiting";
import type { Contact, RecruitingEmailTemplate, RecruitingProspect } from "@/lib/types";

export type RecruitingReady = {
  ready: boolean;
  message: string | null;
};

function missingSetupMessage() {
  return "Run supabase/migrations/202612240014_recruiting.sql in the Supabase SQL editor, then reload.";
}

export async function recruitingTablesReady(): Promise<RecruitingReady> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("recruiting_prospects").select("id").limit(1);
  if (isMissingRelation(error)) {
    return { ready: false, message: missingSetupMessage() };
  }
  if (error) throw new Error(error.message);
  return { ready: true, message: null };
}

export async function ensureRecruitingWorkspace() {
  const user = await requireUser();
  const supabase = await createClient();
  const ready = await recruitingTablesReady();
  if (!ready.ready) return ready;

  const { error: settingsError } = await supabase.from("recruiting_settings").upsert(
    { user_id: user.id, public_enabled: true },
    { onConflict: "user_id" },
  );
  if (settingsError && !isMissingRelation(settingsError)) {
    throw new Error(settingsError.message);
  }

  const { data: existing, error: templateError } = await supabase
    .from("recruiting_email_templates")
    .select("slug")
    .eq("user_id", user.id);
  if (templateError) throw new Error(templateError.message);

  const have = new Set((existing ?? []).map((row) => row.slug as string));
  const missing = DEFAULT_RECRUITING_TEMPLATES.filter((template) => !have.has(template.slug));
  if (missing.length > 0) {
    const { error: insertError } = await supabase.from("recruiting_email_templates").insert(
      missing.map((template) => ({
        user_id: user.id,
        slug: template.slug,
        name: template.name,
        subject: template.subject,
        body: template.body,
      })),
    );
    if (insertError) throw new Error(insertError.message);
  }

  await syncRecruitingTemplatesToMarketing();
  return ready;
}

export async function listRecruitingProspects(): Promise<RecruitingProspect[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recruiting_prospects")
    .select("id, user_id, contact_id, stage, license_status, experience, source, created_at, updated_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (isMissingRelation(error)) return [];
  if (error) throw new Error(error.message);

  const rows = data ?? [];
  if (rows.length === 0) return [];

  const contactIds = rows.map((row) => row.contact_id as string);
  const { data: contacts, error: contactError } = await supabase
    .from("contacts")
    .select("id, name, phone, email, status")
    .eq("user_id", user.id)
    .in("id", contactIds);
  if (contactError) throw new Error(contactError.message);

  const byId = new Map(
    ((contacts ?? []) as Pick<Contact, "id" | "name" | "phone" | "email" | "status">[]).map((contact) => [
      contact.id,
      contact,
    ]),
  );

  return rows.flatMap((row) => {
    const contact = byId.get(row.contact_id as string);
    if (!contact) return [];
    const stage = String(row.stage);
    if (!isRecruitingStage(stage)) return [];
    return [
      {
        id: row.id as string,
        user_id: row.user_id as string,
        contact_id: row.contact_id as string,
        stage: stage as RecruitingStage,
        license_status: (row.license_status as string | null) ?? null,
        experience: (row.experience as string | null) ?? null,
        source: (row.source as string) || "manual",
        created_at: row.created_at as string,
        updated_at: row.updated_at as string,
        name: contact.name,
        phone: contact.phone,
        email: contact.email,
        contact_status: contact.status,
      } satisfies RecruitingProspect,
    ];
  });
}

export async function listRecruitingTemplates(): Promise<RecruitingEmailTemplate[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recruiting_email_templates")
    .select("*")
    .eq("user_id", user.id)
    .order("name");
  if (isMissingRelation(error)) return [];
  if (error) throw new Error(error.message);
  return (data ?? []) as RecruitingEmailTemplate[];
}

export async function marketingManagerAvailable() {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("email_templates").select("id").limit(1);
  return !isMissingRelation(error) && !error;
}

async function syncRecruitingTemplatesToMarketing() {
  const user = await requireUser();
  const supabase = await createClient();
  const { error: probeError } = await supabase.from("email_templates").select("id").limit(1);
  if (isMissingRelation(probeError) || probeError) return;

  const templates = await listRecruitingTemplates();
  for (const template of templates) {
    const { data: existing } = await supabase
      .from("email_templates")
      .select("id")
      .eq("user_id", user.id)
      .eq("name", template.name)
      .maybeSingle();
    if (existing?.id) continue;
    const { error } = await supabase.from("email_templates").insert({
      user_id: user.id,
      name: template.name,
      subject: template.subject,
      blocks: marketingBlocksFromRecruitingTemplate(template),
    });
    if (error && !isMissingRelation(error)) {
      // Marketing Manager tables can exist with a different shape. Recruiting still works.
      return;
    }
  }
}
