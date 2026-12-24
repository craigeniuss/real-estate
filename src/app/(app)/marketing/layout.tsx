import { headers } from "next/headers";
import { MarketingSubnav } from "@/components/marketing/marketing-subnav";
import {
  ensureDefaultMarketingTemplates,
  processDueMarketingCampaigns,
  syncMarketingAudienceFromCrm,
} from "@/lib/marketing-actions";
import { getEmailWorkspace } from "@/lib/email-data";

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") || headerStore.get("host") || "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") || "http";
  const workspace = await getEmailWorkspace();
  if (workspace.ready) {
    await ensureDefaultMarketingTemplates();
    try {
      await syncMarketingAudienceFromCrm();
    } catch {
      // Keep Marketing usable if CRM sync cannot write Email rows yet.
    }
  }
  await processDueMarketingCampaigns(`${proto}://${host}`);

  return (
    <div className="grid min-w-0 gap-6">
      <div>
        <h1 className="font-serif text-3xl text-primary">Marketing</h1>
        <p className="text-muted-foreground">
          Campaigns that send Email templates to Email lists and tags.
        </p>
      </div>
      <MarketingSubnav />
      {children}
    </div>
  );
}
