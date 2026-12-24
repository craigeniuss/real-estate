import Link from "next/link";
import { syncMarketingAudienceFromForm } from "@/lib/marketing-actions";
import { getEmailWorkspace } from "@/lib/email-data";
import { MarketingSetupNotice } from "@/components/marketing/marketing-setup-notice";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function MarketingListsPage() {
  const workspace = await getEmailWorkspace();

  return (
    <div className="grid gap-6">
      {!workspace.ready ? <MarketingSetupNotice emailReady={false} /> : null}

      <Card>
        <CardHeader>
          <CardTitle>Email lists and tags</CardTitle>
          <p className="text-sm text-muted-foreground">
            Marketing sends to the same lists, subscribers, and tags managed in Email. That Email
            section stays in the app.
          </p>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/email/lists">Open Email lists</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/email/subscribers">Open subscribers</Link>
          </Button>
          <form action={syncMarketingAudienceFromForm}>
            <Button type="submit" variant="outline">
              Sync SOI and Past Clients from CRM
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lists</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          {workspace.lists.length === 0 ? (
            <p className="text-sm text-muted-foreground">No Email lists yet.</p>
          ) : (
            workspace.lists.map((list) => (
              <p key={list.id} className="rounded-md border border-border px-3 py-2 text-sm">
                {list.name} · {list.subscriber_count}
              </p>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tags</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {workspace.tags.length === 0 ? (
            <p className="text-sm text-muted-foreground">No Email tags yet.</p>
          ) : (
            workspace.tags.map((tag) => (
              <span key={tag.id} className="rounded-md border border-border px-3 py-1 text-sm">
                {tag.name}
              </span>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
