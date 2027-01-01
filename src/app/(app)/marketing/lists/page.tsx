import Link from "next/link";
import { createEmailList, deleteEmailList, renameEmailList } from "@/lib/email-actions";
import { getEmailWorkspace } from "@/lib/email-data";
import { syncMarketingAudienceFromForm } from "@/lib/marketing-actions";
import { EmailImportPanel } from "@/components/email/email-import-panel";
import { EmptyState } from "@/components/empty-state";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default async function MarketingListsPage() {
  const workspace = await getEmailWorkspace();
  if (!workspace.ready) return null;

  return (
    <div className="grid gap-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl text-primary">Lists</h2>
          <p className="text-sm text-muted-foreground">
            Group subscribers for buyers, past clients, or a farm area. SOI and Past Clients stay
            in sync from CRM contacts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <EmailImportPanel />
          <form action={syncMarketingAudienceFromForm}>
            <Button type="submit" variant="outline">
              Sync SOI and Past Clients from CRM
            </Button>
          </form>
        </div>
      </div>

      <form action={createEmailList} className="grid gap-3 rounded-xl border border-border bg-white p-5 md:grid-cols-[1fr_auto]">
        <Field label="New list" htmlFor="list-name">
          <Input id="list-name" name="name" required maxLength={80} placeholder="Past clients" />
        </Field>
        <div className="flex items-end">
          <Button type="submit">Create list</Button>
        </div>
      </form>

      {workspace.lists.length === 0 ? (
        <EmptyState title="No lists yet" detail="Create a list, then add subscribers by name and email or CSV." />
      ) : (
        <div className="grid gap-3">
          {workspace.lists.map((list) => (
            <article key={list.id} className="grid gap-4 rounded-xl border border-border bg-white p-5 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <Link href={`/marketing/lists/${list.id}`} className="font-semibold text-primary hover:underline">
                  {list.name}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {list.subscriber_count} {list.subscriber_count === 1 ? "subscriber" : "subscribers"}
                </p>
              </div>
              <div className="flex flex-wrap items-end gap-2">
                <form action={renameEmailList} className="flex gap-2">
                  <input type="hidden" name="id" value={list.id} />
                  <Input
                    key={`${list.id}-${list.name}`}
                    name="name"
                    defaultValue={list.name}
                    className="h-9 w-40"
                    aria-label={`Rename ${list.name}`}
                  />
                  <Button type="submit" variant="outline" size="sm">
                    Rename
                  </Button>
                </form>
                <form action={deleteEmailList}>
                  <input type="hidden" name="id" value={list.id} />
                  <Button type="submit" variant="ghost" size="sm">
                    Delete
                  </Button>
                </form>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-border bg-white p-5">
        <h3 className="mb-3 font-sans text-lg font-semibold text-primary">Tags</h3>
        {workspace.tags.length === 0 ? (
          <p className="text-sm text-muted-foreground">No tags yet. Add tags when you add or edit a subscriber.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {workspace.tags.map((tag) => (
              <span key={tag.id} className="rounded-md border border-border px-3 py-1 text-sm">
                {tag.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
