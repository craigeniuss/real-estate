import { headers } from "next/headers";
import { CampaignForm } from "@/components/marketing/campaign-form";
import { MarketingProviderNotice, MarketingSetupNotice } from "@/components/marketing/marketing-setup-notice";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getMarketingWorkspace } from "@/lib/marketing-data";
import { marketingEmailConfigured } from "@/lib/marketing-send";

export default async function NewCampaignPage() {
  const { email, campaigns, properties } = await getMarketingWorkspace();
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") || headerStore.get("host") || "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") || "http";

  return (
    <div className="grid gap-4">
      {!campaigns.ready || !email.ready ? <MarketingSetupNotice emailReady={email.ready} /> : null}
      <MarketingProviderNotice configured={marketingEmailConfigured()} />
      <Card>
        <CardHeader>
          <CardTitle>New campaign</CardTitle>
        </CardHeader>
        <CardContent>
          {email.templates.length === 0 ? (
            <p className="text-sm text-muted-foreground">Create a template before sending a campaign.</p>
          ) : (
            <CampaignForm
              templates={email.templates}
              lists={email.lists}
              tags={email.tags}
              properties={properties}
              origin={`${proto}://${host}`}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
