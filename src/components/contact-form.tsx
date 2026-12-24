import { CONTACT_STATUSES } from "@/lib/constants";
import { formatGroupLabel } from "@/lib/groups";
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
  idPrefix = "contact",
}: {
  action: (formData: FormData) => Promise<void>;
  groups: Group[];
  contact?: Contact;
  submitLabel: string;
  idPrefix?: string;
}) {
  const fieldId = (name: string) => `${idPrefix}-${name}`;

  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      <Field label="Name" htmlFor={fieldId("name")}>
        <Input id={fieldId("name")} name="name" required defaultValue={contact?.name ?? ""} />
      </Field>
      <Field label="Status" htmlFor={fieldId("status")}>
        <Select id={fieldId("status")} name="status" defaultValue={contact?.status ?? "A"}>
          {CONTACT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Letter group" htmlFor={fieldId("group_id")}>
        <Select id={fieldId("group_id")} name="group_id" defaultValue={contact?.group_id ?? ""}>
          <option value="">No group</option>
          {groups.map((group) => (
            <option key={group.id} value={group.id}>
              {formatGroupLabel(group.name)}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Follow-up date" htmlFor={fieldId("follow_up_date")}>
        <Input
          id={fieldId("follow_up_date")}
          name="follow_up_date"
          type="date"
          defaultValue={contact?.follow_up_date ?? ""}
        />
      </Field>
      <Field label="Last touch" htmlFor={fieldId("last_touch")}>
        <Input
          id={fieldId("last_touch")}
          name="last_touch"
          type="date"
          defaultValue={contact?.last_touch ?? ""}
        />
      </Field>
      <Field label="Phone" htmlFor={fieldId("phone")}>
        <Input id={fieldId("phone")} name="phone" defaultValue={contact?.phone ?? ""} />
      </Field>
      <Field label="Second phone" htmlFor={fieldId("phone_2")}>
        <Input id={fieldId("phone_2")} name="phone_2" defaultValue={contact?.phone_2 ?? ""} />
      </Field>
      <Field label="Email" htmlFor={fieldId("email")}>
        <Input id={fieldId("email")} name="email" type="email" defaultValue={contact?.email ?? ""} />
      </Field>
      <Field label="Second email" htmlFor={fieldId("email_2")}>
        <Input
          id={fieldId("email_2")}
          name="email_2"
          type="email"
          defaultValue={contact?.email_2 ?? ""}
        />
      </Field>
      {!contact ? (
        <div className="md:col-span-2">
          <Field label="First note" htmlFor={fieldId("notes")}>
            <Textarea
              id={fieldId("notes")}
              name="notes"
              placeholder="Optional. Saved as a timestamped note."
            />
          </Field>
        </div>
      ) : null}
      <div className="md:col-span-2">
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}
