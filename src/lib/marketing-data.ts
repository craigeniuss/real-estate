import { getEmailWorkspace, listEmailPropertyOptions } from "@/lib/email-data";
import {
  isMissingMarketingRelation,
  normalizeAudience,
  type MarketingCampaign,
} from "@/lib/marketing";
import { normalizeBlocks } from "@/lib/email-marketing";
import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

export type MarketingReady<T> = T & { ready: boolean; emailReady: boolean };

function asCampaign(row: Record<string, unknown>): MarketingCampaign {
  const status = String(row.status ?? "draft");
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    name: String(row.name ?? ""),
    template_id: row.template_id ? String(row.template_id) : null,
    property_id: row.property_id ? String(row.property_id) : null,
    subject: String(row.subject ?? ""),
    blocks: normalizeBlocks(row.blocks),
    status: (
      ["draft", "scheduled", "queued", "sending", "sent", "partial", "failed"] as const
    ).includes(status as MarketingCampaign["status"])
      ? (status as MarketingCampaign["status"])
      : "draft",
    audience: normalizeAudience(row.audience),
    scheduled_at: row.scheduled_at ? String(row.scheduled_at) : null,
    sent_at: row.sent_at ? String(row.sent_at) : null,
    recipient_count: Number(row.recipient_count ?? 0),
    sent_count: Number(row.sent_count ?? 0),
    skipped_count: Number(row.skipped_count ?? 0),
    last_error: row.last_error ? String(row.last_error) : null,
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };
}

export async function listMarketingCampaigns(): Promise<
  MarketingReady<{ campaigns: MarketingCampaign[] }>
> {
  const workspace = await getEmailWorkspace();
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("marketing_campaigns")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (isMissingMarketingRelation(error)) {
    return { ready: false, emailReady: workspace.ready, campaigns: [] };
  }
  if (error) throw new Error(error.message);
  return {
    ready: true,
    emailReady: workspace.ready,
    campaigns: (data ?? []).map((row) => asCampaign(row as Record<string, unknown>)),
  };
}

export async function getMarketingCampaign(id: string): Promise<MarketingCampaign | null> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("marketing_campaigns")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (isMissingMarketingRelation(error)) return null;
  if (error) throw new Error(error.message);
  return data ? asCampaign(data as Record<string, unknown>) : null;
}

export async function getMarketingWorkspace() {
  const [email, campaigns, properties] = await Promise.all([
    getEmailWorkspace(),
    listMarketingCampaigns(),
    listEmailPropertyOptions(),
  ]);
  return {
    email,
    campaigns,
    properties,
  };
}

export { getEmailWorkspace, listEmailPropertyOptions };
export { getEmailTemplate } from "@/lib/email-data";
