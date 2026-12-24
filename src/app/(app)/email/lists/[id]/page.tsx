import Link from "next/link";
import { notFound } from "next/navigation";
import { getEmailWorkspace } from "@/lib/email-data";
import { AddSubscriberForm } from "@/components/email/add-subscriber-form";
import { EmailImportPanel } from "@/components/email/email-import-panel";
import { EmailSetupNotice } from "@/components/email/email-setup-notice";
import { SubscriberRow } from "@/components/email/subscriber-row";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

export default async function EmailListDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const workspace = await getEmailWorkspace();
  if (!workspace.ready) return <EmailSetupNotice />;
  const list = workspace.lists.find((item) => item.id === id);
  if (!list) notFound();
  const subscribers = workspace.subscribers.filter((subscriber) => subscriber.list_ids.includes(list.id));

  return (
    <div className="grid gap-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm">
            <Link href="/email/lists" className="text-primary hover:underline">
              Lists
            </Link>
          </p>
          <h2 className="font-serif text-2xl text-primary">{list.name}</h2>
          <p className="text-sm text-muted-foreground">
            {list.subscriber_count} {list.subscriber_count === 1 ? "subscriber" : "subscribers"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <EmailImportPanel listId={list.id} />
          <Button asChild variant="outline">
            <Link href="/email/subscribers">All subscribers</Link>
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-white p-5">
        <h3 className="mb-4 font-sans text-lg font-semibold text-primary">Add a contact</h3>
        <AddSubscriberForm listId={list.id} />
      </div>

      {subscribers.length === 0 ? (
        <EmptyState title="This list is empty" detail="Add a name and email, or import a CSV." />
      ) : (
        <div className="grid gap-3">
          {subscribers.map((subscriber) => (
            <SubscriberRow key={subscriber.id} subscriber={subscriber} lists={workspace.lists} />
          ))}
        </div>
      )}
    </div>
  );
}
