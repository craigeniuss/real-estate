import Link from "next/link";
import { deleteMarketingCampaign } from "@/lib/marketing-actions";
import { listMarketingCampaigns } from "@/lib/marketing-data";
import { formatCampaignStatus } from "@/lib/marketing";
import { marketingEmailConfigured } from "@/lib/marketing-send";
import { EmptyState } from "@/components/empty-state";
import { MarketingProviderNotice, MarketingSetupNotice } from "@/components/marketing/marketing-setup-notice";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function MarketingPage() {
  const { ready, emailReady, campaigns } = await listMarketingCampaigns();
  const configured = marketingEmailConfigured();

  return (
    <div className="grid gap-6">
      {!ready || !emailReady ? <MarketingSetupNotice emailReady={emailReady} /> : null}
      <MarketingProviderNotice configured={configured} />
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link href="/marketing/campaigns/new">New campaign</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/marketing/templates">Templates</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/email/lists">Email lists</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Campaigns</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          {campaigns.length === 0 ? (
            <EmptyState
              title="No campaigns yet"
              detail="Create a campaign, pick Email lists or tags, then send or schedule it."
            />
          ) : (
            campaigns.map((campaign) => (
              <div
                key={campaign.id}
                className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <Link href={`/marketing/campaigns/${campaign.id}`} className="font-semibold text-primary">
                    {campaign.name}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {formatCampaignStatus(campaign.status)} · {campaign.recipient_count} recipients
                    {campaign.scheduled_at ? ` · ${new Date(campaign.scheduled_at).toLocaleString()}` : ""}
                  </p>
                </div>
                <form action={deleteMarketingCampaign}>
                  <input type="hidden" name="id" value={campaign.id} />
                  <Button type="submit" variant="outline" size="sm">
                    Delete
                  </Button>
                </form>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
