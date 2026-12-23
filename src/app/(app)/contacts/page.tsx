import Link from "next/link";
import { createContact, createGroup } from "@/lib/actions";
import { CONTACT_STATUSES, STATUS_STYLES } from "@/lib/constants";
import { listContacts, listGroups } from "@/lib/data";
import { formatDate } from "@/lib/utils";
import { ContactForm } from "@/components/contact-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Field } from "@/components/field";

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; group?: string }>;
}) {
  const params = await searchParams;
  const [contacts, groups] = await Promise.all([listContacts(), listGroups()]);
  const query = (params.q ?? "").trim().toLowerCase();
  const filtered = contacts.filter((contact) => {
    const matchesQuery =
      !query ||
      [contact.name, contact.email, contact.phone, contact.notes]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(query));
    const matchesStatus = !params.status || contact.status === params.status;
    const matchesGroup = !params.group || contact.group_id === params.group;
    return matchesQuery && matchesStatus && matchesGroup;
  });
  const groupName = (id: string | null) =>
    groups.find((group) => group.id === id)?.name ?? "Ungrouped";

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-serif text-3xl text-primary">Contacts</h1>
        <p className="text-muted-foreground">
          Groups, statuses, and follow-up dates for the book of business.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Search and filter</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 md:grid-cols-4">
            <Input name="q" placeholder="Name, phone, email, notes" defaultValue={params.q ?? ""} />
            <Select name="status" defaultValue={params.status ?? ""}>
              <option value="">All statuses</option>
              {CONTACT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
            <Select name="group" defaultValue={params.group ?? ""}>
              <option value="">All groups</option>
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </Select>
            <Button type="submit">Apply</Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-3">
        {filtered.map((contact) => (
          <Link
            key={contact.id}
            href={`/contacts/${contact.id}`}
            className="rounded-xl border border-border bg-card p-4 hover:bg-muted"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-lg font-semibold">{contact.name}</p>
                <p className="text-sm text-muted-foreground">
                  {groupName(contact.group_id)} · {contact.phone || "No phone"} ·{" "}
                  {contact.email || "No email"}
                </p>
              </div>
              <Badge className={STATUS_STYLES[contact.status]}>{contact.status}</Badge>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Follow-up {formatDate(contact.follow_up_date)} · Last touch{" "}
              {formatDate(contact.last_touch)}
            </p>
          </Link>
        ))}
        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">No contacts match those filters.</p>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add a contact</CardTitle>
        </CardHeader>
        <CardContent>
          <ContactForm action={createContact} groups={groups} submitLabel="Save contact" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add a group</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createGroup} className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
            <Field label="Group name" htmlFor="group-name">
              <Input id="group-name" name="name" required />
            </Field>
            <Field label="Description" htmlFor="group-description">
              <Input id="group-description" name="description" />
            </Field>
            <div className="flex items-end">
              <Button type="submit" variant="outline">
                Create group
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
