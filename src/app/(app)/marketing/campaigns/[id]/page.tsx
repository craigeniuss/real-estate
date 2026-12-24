import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { deleteMarketingCampaign, sendSavedCampaign } from "@/lib/marketing-actions";
import { getMarketingCampaign, listEmailPropertyOptions } from "@/lib/marketing-data";
import { getEmailWorkspace } from "@/lib/email-data";
import { formatCampaignStatus } from "@/lib/marketing";
import { marketingEmailConfigured } from "@/lib/marketing-send";
import { MarketingProviderNotice } from "@/components/marketing/marketing-setup-notice";
import { TemplatePreview } from "@/components/email/template-preview";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function CampaignDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string }>;
}) {
  const { id } = await params;
  const { notice } = await searchParams;
  const campaign = await getMarketingCampaign(id);
  if (!campaign) notFound();
  const [properties, email] = await Promise.all([listEmailPropertyOptions(), getEmailWorkspace()]);
  const selected = campaign.property_id
    ? properties.find((property) => property.id === campaign.property_id)
    : undefined;
  const previewProperties = selected
    ? [selected, ...properties.filter((property) => property.id !== selected.id)]
    : properties;
  const listNames = email.lists
    .filter((list) => campaign.audience.listIds.includes(list.id))
    .map((list) => list.name);
  const tagNames = email.tags
    .filter((tag) => campaign.audience.tagIds.includes(tag.id))
    .map((tag) => tag.name);
  const configured = marketingEmailConfigured();
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") || headerStore.get("host") || "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") || "http";

  return (
    <div className="grid min-w-0 gap-4">
      {notice ? <p className="rounded-md border border-primary bg-muted px-3 py-2 text-sm">{notice}</p> : null}
      {notice ? null : <MarketingProviderNotice configured={configured} />}
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>{campaign.name}</CardTitle>
          <p className="text-sm text-muted-foreground">
            {formatCampaignStatus(campaign.status)} · {campaign.recipient_count} recipients
            {campaign.sent_count ? ` · ${campaign.sent_count} sent` : ""}
            {campaign.skipped_count ? ` · ${campaign.skipped_count} skipped` : ""}
          </p>
        </CardHeader>
        <CardContent className="grid min-w-0 gap-4">
          <p className="text-sm">
            Lists: {listNames.length ? listNames.join(", ") : "None"} · Tags:{" "}
            {tagNames.length ? tagNames.join(", ") : "None"}
          </p>
          {campaign.scheduled_at ? (
            <p className="text-sm">Scheduled for {new Date(campaign.scheduled_at).toLocaleString()}</p>
          ) : null}
          {campaign.last_error ? <p className="text-sm">{campaign.last_error}</p> : null}
          <div className="flex flex-wrap gap-2">
            {campaign.status !== "sent" ? (
              <form action={sendSavedCampaign}>
                <input type="hidden" name="id" value={campaign.id} />
                <input type="hidden" name="origin" value={`${proto}://${host}`} />
                <Button type="submit">Send now</Button>
              </form>
            ) : null}
            <form action={deleteMarketingCampaign}>
              <input type="hidden" name="id" value={campaign.id} />
              <Button type="submit" variant="outline">
                Delete
              </Button>
            </form>
          </div>
          <div className="grid min-w-0 gap-4 xl:grid-cols-2">
            <div className="min-w-0">
              <p className="mb-2 text-sm font-semibold">Desktop preview</p>
              <TemplatePreview
                subject={campaign.subject}
                blocks={campaign.blocks}
                properties={previewProperties}
                viewport="desktop"
              />
            </div>
            <div className="min-w-0">
              <p className="mb-2 text-sm font-semibold">Mobile preview</p>
              <TemplatePreview
                subject={campaign.subject}
                blocks={campaign.blocks}
                properties={previewProperties}
                viewport="mobile"
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
