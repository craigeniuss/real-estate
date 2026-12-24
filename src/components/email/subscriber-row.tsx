import {
  addEmailSubscriberTag,
  deleteEmailSubscriber,
  removeEmailSubscriberTag,
  setEmailSubscriberLists,
  updateEmailSubscriberStatus,
} from "@/lib/email-actions";
import type { EmailList, EmailSubscriber } from "@/lib/email-marketing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function SubscriberRow({
  subscriber,
  lists,
}: {
  subscriber: EmailSubscriber;
  lists: EmailList[];
}) {
  return (
    <article className="grid gap-4 rounded-xl border border-border bg-white p-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-foreground">{subscriber.name}</p>
          <Badge className={subscriber.status === "subscribed" ? "border-primary text-primary" : "border-border text-muted-foreground"}>
            {subscriber.status === "subscribed" ? "Subscribed" : "Unsubscribed"}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">{subscriber.email}</p>
        <div className="flex flex-wrap gap-1.5">
          {subscriber.tags.map((tag) => (
            <form key={tag.id} action={removeEmailSubscriberTag}>
              <input type="hidden" name="subscriber_id" value={subscriber.id} />
              <input type="hidden" name="tag_id" value={tag.id} />
              <button
                type="submit"
                className="rounded-full bg-[#f4f4f4] px-2.5 py-1 text-xs font-semibold text-foreground"
                aria-label={`Remove tag ${tag.name}`}
              >
                {tag.name} ×
              </button>
            </form>
          ))}
        </div>
        <form action={addEmailSubscriberTag} className="flex max-w-sm gap-2">
          <input type="hidden" name="subscriber_id" value={subscriber.id} />
          <Input name="name" placeholder="Add tag" className="h-9" />
          <Button type="submit" variant="outline" size="sm">
            Tag
          </Button>
        </form>
      </div>
      <div className="grid gap-3">
        <form action={updateEmailSubscriberStatus} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="id" value={subscriber.id} />
          <label className="grid min-w-40 flex-1 gap-1 text-sm">
            Status
            <Select
              key={`${subscriber.id}-${subscriber.status}`}
              name="status"
              defaultValue={subscriber.status}
              className="h-9"
            >
              <option value="subscribed">Subscribed</option>
              <option value="unsubscribed">Unsubscribed</option>
            </Select>
          </label>
          <Button type="submit" variant="outline" size="sm">
            Save status
          </Button>
        </form>
        <form
          key={`${subscriber.id}-${subscriber.list_ids.slice().sort().join(",")}`}
          action={setEmailSubscriberLists}
          className="grid gap-2"
        >
          <input type="hidden" name="subscriber_id" value={subscriber.id} />
          <p className="text-sm font-semibold">Lists</p>
          <div className="flex flex-wrap gap-2">
            {lists.length === 0 ? (
              <p className="text-sm text-muted-foreground">Create a list first.</p>
            ) : (
              lists.map((list) => (
                <label key={list.id} className="flex items-center gap-2 rounded-md border border-border px-2 py-1 text-sm">
                  <input
                    type="checkbox"
                    name="list_id"
                    value={list.id}
                    defaultChecked={subscriber.list_ids.includes(list.id)}
                  />
                  {list.name}
                </label>
              ))
            )}
          </div>
          {lists.length > 0 ? (
            <Button type="submit" variant="outline" size="sm" className="w-fit">
              Save lists
            </Button>
          ) : null}
        </form>
        <form action={deleteEmailSubscriber}>
          <input type="hidden" name="id" value={subscriber.id} />
          <Button type="submit" variant="ghost" size="sm">
            Remove subscriber
          </Button>
        </form>
      </div>
    </article>
  );
}
