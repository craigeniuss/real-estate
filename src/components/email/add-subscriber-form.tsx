import { addEmailSubscriber } from "@/lib/email-actions";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AddSubscriberForm({ listId }: { listId?: string }) {
  return (
    <form action={addEmailSubscriber} className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto]">
      {listId ? <input type="hidden" name="list_id" value={listId} /> : null}
      <Field label="Name" htmlFor={listId ? `subscriber-name-${listId}` : "subscriber-name"}>
        <Input
          id={listId ? `subscriber-name-${listId}` : "subscriber-name"}
          name="name"
          required
          placeholder="Alex Buyer"
        />
      </Field>
      <Field label="Email" htmlFor={listId ? `subscriber-email-${listId}` : "subscriber-email"}>
        <Input
          id={listId ? `subscriber-email-${listId}` : "subscriber-email"}
          name="email"
          type="email"
          required
          placeholder="alex@example.com"
        />
      </Field>
      <Field label="Tags" htmlFor={listId ? `subscriber-tags-${listId}` : "subscriber-tags"}>
        <Input
          id={listId ? `subscriber-tags-${listId}` : "subscriber-tags"}
          name="tags"
          placeholder="Buyer, Past client"
        />
      </Field>
      <div className="flex items-end">
        <Button type="submit">Add subscriber</Button>
      </div>
    </form>
  );
}
