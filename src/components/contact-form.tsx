import { CONTACT_SOURCES, CONTACT_STATUSES, CONTACT_TIERS, CONTACT_TYPES } from "@/lib/constants";
import { contactUsesTier } from "@/lib/contact-crm";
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
  crmFieldsReady = true,
  tags = [],
}: {
  action: (formData: FormData) => Promise<void>;
  groups: Group[];
  contact?: Contact;
  submitLabel: string;
  idPrefix?: string;
  crmFieldsReady?: boolean;
  tags?: string[];
}) {
  const fieldId = (name: string) => `${idPrefix}-${name}`;
  const selectedTypes = contact?.types ?? [];
  const showTierHint = contact ? contactUsesTier(contact) : true;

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
      <Field label="Last contact date" htmlFor={fieldId("last_touch")}>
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
      <div className="md:col-span-2">
        <Field label="Tags" htmlFor={fieldId("tags")}>
          <Input
            id={fieldId("tags")}
            name="tags"
            defaultValue={tags.join(", ")}
            placeholder="Comma-separated tags"
          />
        </Field>
      </div>
      {crmFieldsReady ? (
        <>
          <Field label="Source" htmlFor={fieldId("source")}>
            <Input
              id={fieldId("source")}
              name="source"
              list={fieldId("source-options")}
              defaultValue={contact?.source ?? ""}
              placeholder="Website, Referral, Open House…"
            />
            <datalist id={fieldId("source-options")}>
              {CONTACT_SOURCES.map((source) => (
                <option key={source} value={source} />
              ))}
            </datalist>
          </Field>
          <Field label="Tier" htmlFor={fieldId("tier")}>
            <Select id={fieldId("tier")} name="tier" defaultValue={contact?.tier ?? ""}>
              <option value="">No tier</option>
              {CONTACT_TIERS.map((tier) => (
                <option key={tier} value={tier}>
                  {tier}
                </option>
              ))}
            </Select>
            {showTierHint ? (
              <p className="mt-1 text-xs text-muted-foreground">A/B/C is for SOI and Past Clients.</p>
            ) : null}
          </Field>
          <Field label="Birthday" htmlFor={fieldId("birthday")}>
            <Input
              id={fieldId("birthday")}
              name="birthday"
              type="date"
              defaultValue={contact?.birthday ?? ""}
            />
          </Field>
          <Field label="Home anniversary" htmlFor={fieldId("home_anniversary")}>
            <Input
              id={fieldId("home_anniversary")}
              name="home_anniversary"
              type="date"
              defaultValue={contact?.home_anniversary ?? ""}
            />
          </Field>
          <div className="md:col-span-2">
            <p className="mb-2 text-sm font-semibold">Types</p>
            <div className="flex flex-wrap gap-2">
              {CONTACT_TYPES.map((type) => (
                <label
                  key={type}
                  className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    name="types"
                    value={type}
                    defaultChecked={selectedTypes.includes(type)}
                  />
                  {type}
                </label>
              ))}
            </div>
          </div>
        </>
      ) : (
        <p className="md:col-span-2 rounded-md border border-border bg-muted px-3 py-2 text-sm">
          Types, source, birthday, home anniversary, and tier need the new contact fields. Run the SQL
          from this change, then refresh.
        </p>
      )}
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
      ) : contact.notes ? (
        <div className="md:col-span-2">
          <Field label="Notes" htmlFor={fieldId("notes-preview")}>
            <Textarea
              id={fieldId("notes-preview")}
              readOnly
              defaultValue={contact.notes}
              className="min-h-24"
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
