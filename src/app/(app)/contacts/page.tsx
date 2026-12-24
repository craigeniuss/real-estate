import Link from "next/link";
import { CONTACT_STATUSES } from "@/lib/constants";
import { listBoardCustomColumns, listContactBoardExtras, listContactTags, listContacts, listGroups, listProperties } from "@/lib/data";
import { contactTagKey } from "@/lib/board";
import type { ContactBoardItem } from "@/lib/types";
import { AddContactPanel } from "@/components/add-contact-panel";
import { ContactsBoard } from "@/components/contacts-board";
import { ImportContactsPanel } from "@/components/import-contacts-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; tag?: string; archived?: string }>;
}) {
  const params = await searchParams;
  const showArchived = params.archived === "1";
  const [contacts, groups, properties, extras, customColumns, contactTags] = await Promise.all([
    listContacts({ archived: showArchived }),
    listGroups(),
    listProperties(),
    listContactBoardExtras(),
    listBoardCustomColumns("contacts"),
    listContactTags(),
  ]);
  const boardContacts: ContactBoardItem[] = contacts.map((contact) => {
    const notes = extras.notesByContact[contact.id];
    return {
      ...contact,
      latest_note: notes?.body ?? contact.notes,
      latest_note_id: notes?.id ?? null,
      note_count: notes?.count ?? (contact.notes ? 1 : 0),
      properties: extras.propertiesByContact[contact.id] ?? [],
      relationships: extras.relationshipsByContact[contact.id] ?? [],
      tags: contactTags.tagsByContact[contact.id] ?? [],
    };
  });
  const query = (params.q ?? "").trim().toLowerCase();
  const tagFilter = (params.tag ?? "").trim();
  const filtered = boardContacts.filter((contact) => {
    const haystack = [
      contact.name,
      contact.phone,
      contact.phone_2,
      contact.email,
      contact.email_2,
      contact.latest_note,
      contact.notes,
      ...contact.tags,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    const matchesQuery = !query || haystack.includes(query);
    const matchesStatus = !params.status || contact.status === params.status;
    const matchesTag =
      !tagFilter || contact.tags.some((tag) => contactTagKey(tag) === contactTagKey(tagFilter));
    return matchesQuery && matchesStatus && matchesTag;
  });
  const hideEmptyGroups = Boolean(query || params.status || tagFilter);

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-primary">Contacts</h1>
          <p className="text-muted-foreground">
            Board view of status groups, notes, linked properties, relationships, and follow-up.
            Open a row for the full record.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AddContactPanel groups={groups} />
          <ImportContactsPanel />
          <Button asChild variant="outline">
            <Link href={showArchived ? "/contacts" : "/contacts?archived=1"}>
              {showArchived ? "Active contacts" : "Archived contacts"}
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#d0d4e4] bg-white px-3 py-2">
        <span className="rounded-md bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground">
          Main table
        </span>
        <form className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
          {showArchived ? <input type="hidden" name="archived" value="1" /> : null}
          <Input
            name="q"
            placeholder="Search this board"
            defaultValue={params.q ?? ""}
            className="h-9"
          />
          <Select name="status" defaultValue={params.status ?? ""} className="h-9" aria-label="Filter by status">
            <option value="">All statuses</option>
            {CONTACT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </Select>
          <Select name="tag" defaultValue={params.tag ?? ""} className="h-9" aria-label="Filter by tag">
            <option value="">All tags</option>
            {contactTags.names.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </Select>
          <Button type="submit" variant="outline" size="sm">
            Filter
          </Button>
        </form>
      </div>

      <ContactsBoard
        contacts={filtered}
        properties={properties.map((property) => ({ id: property.id, address: property.address }))}
        allContacts={contacts.map((contact) => ({ id: contact.id, name: contact.name }))}
        hideEmptyGroups={hideEmptyGroups}
        linksReady={extras.linksReady}
        customColumns={customColumns.columns}
        customValues={customColumns.values}
        customFileUrls={customColumns.fileUrls}
        customColumnsReady={customColumns.ready}
        customColumnTypesReady={customColumns.typesReady}
        tagsReady={contactTags.ready}
        tagOptions={contactTags.names}
      />
    </div>
  );
}
