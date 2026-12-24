import Link from "next/link";
import { getEmailWorkspace } from "@/lib/email-data";
import { AddSubscriberForm } from "@/components/email/add-subscriber-form";
import { EmailImportPanel } from "@/components/email/email-import-panel";
import { EmailSetupNotice } from "@/components/email/email-setup-notice";
import { SubscriberRow } from "@/components/email/subscriber-row";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export default async function EmailSubscribersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; list?: string; tag?: string }>;
}) {
  const params = await searchParams;
  const workspace = await getEmailWorkspace();
  if (!workspace.ready) return <EmailSetupNotice />;

  const query = (params.q ?? "").trim().toLowerCase();
  const status = params.status === "subscribed" || params.status === "unsubscribed" ? params.status : "";
  const listId = params.list ?? "";
  const tagId = params.tag ?? "";

  const filtered = workspace.subscribers.filter((subscriber) => {
    const haystack = [subscriber.name, subscriber.email, ...subscriber.tags.map((tag) => tag.name)]
      .join(" ")
      .toLowerCase();
    const matchesQuery = !query || haystack.includes(query);
    const matchesStatus = !status || subscriber.status === status;
    const matchesList = !listId || subscriber.list_ids.includes(listId);
    const matchesTag = !tagId || subscriber.tags.some((tag) => tag.id === tagId);
    return matchesQuery && matchesStatus && matchesList && matchesTag;
  });

  return (
    <div className="grid gap-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl text-primary">Subscribers</h2>
          <p className="text-sm text-muted-foreground">
            Search, filter, and assign people to lists and tags.
          </p>
        </div>
        <EmailImportPanel />
      </div>

      <div className="rounded-xl border border-border bg-white p-5">
        <h3 className="mb-4 font-sans text-lg font-semibold text-primary">Add a subscriber</h3>
        <AddSubscriberForm />
      </div>

      <form
        key={`${params.q ?? ""}-${status}-${listId}-${tagId}`}
        className="grid gap-2 rounded-xl border border-border bg-white p-4 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))_auto]"
      >
        <Input name="q" defaultValue={params.q ?? ""} placeholder="Search name, email, or tag" className="h-9" />
        <Select name="status" defaultValue={status} className="h-9" aria-label="Filter by status">
          <option value="">All statuses</option>
          <option value="subscribed">Subscribed</option>
          <option value="unsubscribed">Unsubscribed</option>
        </Select>
        <Select name="list" defaultValue={listId} className="h-9" aria-label="Filter by list">
          <option value="">All lists</option>
          {workspace.lists.map((list) => (
            <option key={list.id} value={list.id}>
              {list.name}
            </option>
          ))}
        </Select>
        <Select name="tag" defaultValue={tagId} className="h-9" aria-label="Filter by tag">
          <option value="">All tags</option>
          {workspace.tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.name}
            </option>
          ))}
        </Select>
        <div className="flex gap-2">
          <Button type="submit" variant="outline" size="sm">
            Filter
          </Button>
          {query || status || listId || tagId ? (
            <Button asChild variant="ghost" size="sm">
              <Link href="/email/subscribers">Clear</Link>
            </Button>
          ) : null}
        </div>
      </form>

      {filtered.length === 0 ? (
        <EmptyState
          title={workspace.subscribers.length === 0 ? "No subscribers yet" : "No matching subscribers"}
          detail="Add a name and email, import a CSV, or clear the filters."
        />
      ) : (
        <div className="grid gap-3">
          {filtered.map((subscriber) => (
            <SubscriberRow key={subscriber.id} subscriber={subscriber} lists={workspace.lists} />
          ))}
        </div>
      )}
    </div>
  );
}
