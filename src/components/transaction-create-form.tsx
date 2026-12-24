import { createTransaction } from "@/lib/transaction-actions";
import { TRANSACTION_DATE_FIELDS } from "@/lib/transactions";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function TransactionCreateForm({
  contacts,
  properties,
  defaultContactId,
  defaultPropertyId,
}: {
  contacts: { id: string; name: string }[];
  properties: { id: string; address: string }[];
  defaultContactId?: string;
  defaultPropertyId?: string;
}) {
  return (
    <form action={createTransaction} className="grid gap-4">
      <Field label="Title" htmlFor="title">
        <Input id="title" name="title" placeholder="Defaults to the listing address or contact name" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contact" htmlFor="contact_id">
          <Select id="contact_id" name="contact_id" defaultValue={defaultContactId ?? ""}>
            <option value="">No contact</option>
            {contacts.map((contact) => (
              <option key={contact.id} value={contact.id}>
                {contact.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Listing" htmlFor="property_id">
          <Select id="property_id" name="property_id" defaultValue={defaultPropertyId ?? ""}>
            <option value="">No listing</option>
            {properties.map((property) => (
              <option key={property.id} value={property.id}>
                {property.address}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <p className="text-sm text-muted-foreground">Choose a contact, a listing, or both.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {TRANSACTION_DATE_FIELDS.map(([field, label]) => (
          <Field key={field} label={label} htmlFor={field}>
            <Input id={field} name={field} type="date" />
          </Field>
        ))}
      </div>
      <Field label="Notes" htmlFor="notes">
        <Textarea id="notes" name="notes" placeholder="Lender, title company, or other deal notes" />
      </Field>
      <div>
        <Button type="submit">Create transaction</Button>
      </div>
    </form>
  );
}
