import Link from "next/link";
import { createContact } from "@/lib/actions";
import { CONTACT_STATUSES } from "@/lib/constants";
import { listContacts, listGroups } from "@/lib/data";
import { formatDate, todayIso } from "@/lib/utils";
import { ContactForm } from "@/components/contact-form";
import {
  ContactQuickActions,
  FollowUpInput,
  LastTouchButton,
  StatusSelect,
} from "@/components/contact-quick-actions";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; group?: string; archived?: string }>;
}) {
  const params = await searchParams;
  const showArchived = params.archived === "1";
  const [contacts, groups] = await Promise.all([
    listContacts({ archived: showArchived }),
    listGroups(),
  ]);
  const query = (params.q ?? "").trim().toLowerCase();
  const filtered = contacts.filter((contact) => {
    const haystack = [contact.name, contact.phone, contact.phone_2, contact.email, contact.email_2]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    const matchesQuery = !query || haystack.includes(query);
    const matchesStatus = !params.status || contact.status === params.status;
    const matchesGroup =
      !params.group ||
      (params.group === "ungrouped" ? !contact.group_id : contact.group_id === params.group);
    return matchesQuery && matchesStatus && matchesGroup;
  });
  const groupName = (id: string | null) =>
    groups.find((group) => group.id === id)?.name ?? "Ungrouped";
  const today = todayIso();

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-primary">Contacts</h1>
          <p className="text-muted-foreground">
            Scan status, last touch, and follow-up without opening every record.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href={showArchived ? "/contacts" : "/contacts?archived=1"}>
              {showArchived ? "Active contacts" : "Archived contacts"}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/groups">Manage groups</Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <form className="grid gap-3 md:grid-cols-4">
            <Input
              name="q"
              placeholder="Search name, phone, or email"
              defaultValue={params.q ?? ""}
            />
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
              <option value="ungrouped">Ungrouped</option>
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

      <div className="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="border-b border-border bg-muted text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-3 font-semibold">Name</th>
              <th className="px-3 py-3 font-semibold">Status</th>
              <th className="px-3 py-3 font-semibold">Last touch</th>
              <th className="px-3 py-3 font-semibold">Follow-up</th>
              <th className="px-3 py-3 font-semibold">Phone</th>
              <th className="px-3 py-3 font-semibold">Email</th>
              <th className="px-3 py-3 font-semibold">Group</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((contact) => {
              const overdue = Boolean(contact.follow_up_date && contact.follow_up_date < today);
              return (
                <tr key={contact.id} className="border-b border-border align-top last:border-0">
                  <td className="px-3 py-3">
                    <Link href={`/contacts/${contact.id}`} className="font-semibold text-primary">
                      {contact.name}
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <StatusSelect contact={contact} />
                  </td>
                  <td className="px-3 py-3">
                    <p className="mb-1 whitespace-nowrap">{formatDate(contact.last_touch)}</p>
                    <LastTouchButton contact={contact} />
                  </td>
                  <td className="px-3 py-3">
                    <p className={`mb-1 whitespace-nowrap ${overdue ? "font-semibold text-danger" : ""}`}>
                      {formatDate(contact.follow_up_date)}
                      {overdue ? " · Overdue" : ""}
                    </p>
                    <FollowUpInput contact={contact} />
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">{contact.phone || "—"}</td>
                  <td className="px-3 py-3">{contact.email || "—"}</td>
                  <td className="px-3 py-3">{groupName(contact.group_id)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title={contacts.length === 0 ? (showArchived ? "No archived contacts" : "No contacts yet") : "No contacts match"}
              detail={contacts.length === 0 ? "Add a contact below, or restore one from the archive." : "Try a different search, status, or group."}
            />
          </div>
        ) : null}
      </div>

      <div className="grid gap-3 md:hidden">
        {filtered.map((contact) => {
          const overdue = Boolean(contact.follow_up_date && contact.follow_up_date < today);
          return (
            <article key={contact.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <Link href={`/contacts/${contact.id}`} className="text-lg font-semibold text-primary">
                  {contact.name}
                </Link>
                <span className="text-sm text-muted-foreground">{groupName(contact.group_id)}</span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-muted-foreground">Phone</dt>
                  <dd>{contact.phone || "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="break-all">{contact.email || "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Last touch</dt>
                  <dd>{formatDate(contact.last_touch)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Follow-up</dt>
                  <dd className={overdue ? "font-semibold text-danger" : ""}>
                    {formatDate(contact.follow_up_date)}
                    {overdue ? " · Overdue" : ""}
                  </dd>
                </div>
              </dl>
              <div className="mt-3">
                <ContactQuickActions contact={contact} />
              </div>
            </article>
          );
        })}
        {filtered.length === 0 ? (
          <EmptyState
            title={contacts.length === 0 ? (showArchived ? "No archived contacts" : "No contacts yet") : "No contacts match"}
            detail={contacts.length === 0 ? "Add a contact below, or restore one from the archive." : "Try a different search, status, or group."}
          />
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
    </div>
  );
}
