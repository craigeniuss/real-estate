import Link from "next/link";
import { notFound } from "next/navigation";
import { addContactNote, archiveContact, restoreContact, updateContact } from "@/lib/actions";
import {
  contactCrmFieldsReady,
  getContact,
  listContactBoardExtras,
  listContactNotes,
  listContactTags,
  listContacts,
  listGroups,
  listProperties,
} from "@/lib/data";
import {
  automationsReady,
  getContactAutomationFacts,
  listAutomationLogs,
} from "@/lib/automations";
import { formatDate } from "@/lib/utils";
import { ContactForm } from "@/components/contact-form";
import { ContactLinks } from "@/components/contact-links";
import { ContactAutomationPanel } from "@/components/contact-automation-panel";
import { ContactQuickActions } from "@/components/contact-quick-actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/field";

export default async function ContactDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const { saved } = await searchParams;
  const [contact, groups, notes, extras, properties, contacts, contactTags, crmFieldsReady, factsReady] =
    await Promise.all([
      getContact(id),
      listGroups(),
      listContactNotes(id),
      listContactBoardExtras(),
      listProperties(),
      listContacts(),
      listContactTags(),
      contactCrmFieldsReady(),
      automationsReady().catch(() => false),
    ]);
  if (!contact) notFound();
  const tags = contactTags.tagsByContact[contact.id] ?? [];
  const [facts, automationLogs] = factsReady
    ? await Promise.all([getContactAutomationFacts(id), listAutomationLogs(id, 20)])
    : [null, []];

  async function save(formData: FormData) {
    "use server";
    await updateContact(id, formData);
  }

  async function archive() {
    "use server";
    await archiveContact(id);
  }

  async function restore() {
    "use server";
    await restoreContact(id);
  }

  async function addNote(formData: FormData) {
    "use server";
    await addContactNote(id, formData);
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-primary">{contact.name}</h1>
          <p className="text-muted-foreground">
            {contact.status}
            {contact.types.length ? ` · ${contact.types.join(", ")}` : ""}
            {contact.tier ? ` · Tier ${contact.tier}` : ""}
            {contact.source ? ` · ${contact.source}` : ""}
            {" · "}Last touch {formatDate(contact.last_touch)} · Follow-up{" "}
            {formatDate(contact.follow_up_date)}
          </p>
          {contact.birthday || contact.home_anniversary ? (
            <p className="text-sm text-muted-foreground">
              {contact.birthday ? `Birthday ${formatDate(contact.birthday)}` : null}
              {contact.birthday && contact.home_anniversary ? " · " : null}
              {contact.home_anniversary
                ? `Home anniversary ${formatDate(contact.home_anniversary)}`
                : null}
            </p>
          ) : null}
          {tags.length > 0 ? (
            <p className="text-sm text-muted-foreground">Tags: {tags.join(", ")}</p>
          ) : null}
        </div>
        <Button asChild>
          <Link href={`/transactions/new?contact=${contact.id}`}>Start transaction</Link>
        </Button>
      </div>
      {saved ? (
        <p className="rounded-md border border-primary bg-muted px-3 py-2 text-sm text-foreground">
          Contact saved.
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Notes</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <form action={addNote} className="grid gap-3">
            <Field label="Add a note" htmlFor="body">
              <Textarea id="body" name="body" required placeholder="What happened on this touch?" />
            </Field>
            <div>
              <Button type="submit">Save note</Button>
            </div>
          </form>
          <div className="grid gap-3">
            {notes.map((note) => (
              <article key={note.id} className="rounded-md border border-border px-3 py-2">
                <p className="text-xs font-semibold text-muted-foreground">
                  {new Date(note.created_at).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{note.body}</p>
              </article>
            ))}
            {notes.length === 0 ? (
              <p className="text-sm text-muted-foreground">No notes yet.</p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <ContactAutomationPanel
        contactId={contact.id}
        facts={facts}
        logs={automationLogs}
        ready={factsReady}
        contactAnniversary={contact.home_anniversary}
        recruitingType={contact.types.includes("Recruiting Prospect")}
      />

      <Card>
        <CardHeader>
          <CardTitle>Quick update</CardTitle>
        </CardHeader>
        <CardContent>
          <ContactQuickActions contact={contact} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contact details</CardTitle>
        </CardHeader>
        <CardContent>
          <ContactForm
            action={save}
            groups={groups}
            contact={contact}
            submitLabel="Save changes"
            crmFieldsReady={crmFieldsReady}
            tags={tags}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Links</CardTitle>
        </CardHeader>
        <CardContent>
          {extras.linksReady ? (
            <ContactLinks
              contactId={contact.id}
              properties={properties.map((property) => ({
                id: property.id,
                address: property.address,
              }))}
              linkedProperties={extras.propertiesByContact[contact.id] ?? []}
              contacts={contacts
                .filter((item) => item.id !== contact.id)
                .map((item) => ({ id: item.id, name: item.name }))}
              relationships={extras.relationshipsByContact[contact.id] ?? []}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Property and relationship links need the new contact link tables. Run the SQL from this
              change, then refresh.
            </p>
          )}
        </CardContent>
      </Card>

      {contact.archived_at ? (
        <form action={restore}>
          <Button type="submit">Restore contact</Button>
        </form>
      ) : (
        <form action={archive}>
          <Button type="submit" variant="danger">
            Archive contact
          </Button>
        </form>
      )}
    </div>
  );
}
