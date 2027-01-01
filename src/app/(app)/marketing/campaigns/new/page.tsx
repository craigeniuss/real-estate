import { headers } from "next/headers";
import { CampaignForm } from "@/components/marketing/campaign-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getMarketingWorkspace } from "@/lib/marketing-data";

export default async function NewCampaignPage() {
  const { email, properties } = await getMarketingWorkspace();
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") || headerStore.get("host") || "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") || "http";

  return (
    <div className="grid gap-4">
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
