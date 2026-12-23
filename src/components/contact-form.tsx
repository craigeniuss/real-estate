import { CONTACT_STATUSES } from "@/lib/constants";
import type { Contact, Group } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/field";

export function ContactForm({
  action,
  groups,
  contact,
  submitLabel,
}: {
  action: (formData: FormData) => Promise<void>;
  groups: Group[];
  contact?: Contact;
  submitLabel: string;
}) {
  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      <Field label="Name" htmlFor="name">
        <Input id="name" name="name" required defaultValue={contact?.name ?? ""} />
      </Field>
      <Field label="Status" htmlFor="status">
        <Select id="status" name="status" defaultValue={contact?.status ?? "A"}>
          {CONTACT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Group" htmlFor="group_id">
        <Select id="group_id" name="group_id" defaultValue={contact?.group_id ?? ""}>
          <option value="">No group</option>
          {groups.map((group) => (
            <option key={group.id} value={group.id}>
              {group.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Follow-up date" htmlFor="follow_up_date">
        <Input
          id="follow_up_date"
          name="follow_up_date"
          type="date"
          defaultValue={contact?.follow_up_date ?? ""}
        />
      </Field>
      <Field label="Last touch" htmlFor="last_touch">
        <Input
          id="last_touch"
          name="last_touch"
          type="date"
          defaultValue={contact?.last_touch ?? ""}
        />
      </Field>
      <Field label="Phone" htmlFor="phone">
        <Input id="phone" name="phone" defaultValue={contact?.phone ?? ""} />
      </Field>
      <Field label="Second phone" htmlFor="phone_2">
        <Input id="phone_2" name="phone_2" defaultValue={contact?.phone_2 ?? ""} />
      </Field>
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" defaultValue={contact?.email ?? ""} />
      </Field>
      <Field label="Second email" htmlFor="email_2">
        <Input
          id="email_2"
          name="email_2"
          type="email"
          defaultValue={contact?.email_2 ?? ""}
        />
      </Field>
      {!contact ? (
        <div className="md:col-span-2">
          <Field label="First note" htmlFor="notes">
            <Textarea id="notes" name="notes" placeholder="Optional. Saved as a timestamped note." />
          </Field>
        </div>
      ) : null}
      <div className="md:col-span-2">
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}
