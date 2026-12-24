import Link from "next/link";
import { CONTACT_STATUSES, CONTACT_TIERS, CONTACT_TYPES } from "@/lib/constants";
import {
  contactCrmFieldsReady,
  listBoardCustomColumns,
  listContactBoardExtras,
  listContactTags,
  listContacts,
  listGroups,
  listProperties,
} from "@/lib/data";
import { contactTagKey } from "@/lib/board";
import type { ContactBoardItem } from "@/lib/types";
import { AddContactPanel } from "@/components/add-contact-panel";
import { ContactsBoard } from "@/components/contacts-board";
import { ContactsToday } from "@/components/contacts-today";
import { ImportContactsPanel } from "@/components/import-contacts-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    tag?: string;
    type?: string;
    tier?: string;
    archived?: string;
    view?: string;
  }>;
}) {
  const params = await searchParams;
  const showArchived = params.archived === "1";
  const showToday = params.view === "today";
  const [contacts, groups, properties, extras, customColumns, contactTags, crmFieldsReady] =
    await Promise.all([
      listContacts({ archived: showArchived }),
      listGroups(),
      listProperties(),
      listContactBoardExtras(),
      listBoardCustomColumns("contacts"),
      listContactTags(),
      contactCrmFieldsReady(),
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
      contact.source,
      contact.tier,
      ...contact.types,
      ...contact.tags,
      ...contact.properties.map((property) => property.label),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    const matchesQuery = !query || haystack.includes(query);
    const matchesStatus = !params.status || contact.status === params.status;
    const matchesTag =
      !tagFilter || contact.tags.some((tag) => contactTagKey(tag) === contactTagKey(tagFilter));
    const matchesType = !params.type || contact.types.includes(params.type as (typeof contact.types)[number]);
    const matchesTier = !params.tier || contact.tier === params.tier;
    return matchesQuery && matchesStatus && matchesTag && matchesType && matchesTier;
  });
  const hideEmptyGroups = Boolean(query || params.status || tagFilter || params.type || params.tier);
  const viewQuery = new URLSearchParams();
  if (showArchived) viewQuery.set("archived", "1");
  if (params.q) viewQuery.set("q", params.q);
  if (params.status) viewQuery.set("status", params.status);
  if (params.tag) viewQuery.set("tag", params.tag);
  if (params.type) viewQuery.set("type", params.type);
  if (params.tier) viewQuery.set("tier", params.tier);
  const boardHref = `/contacts${viewQuery.toString() ? `?${viewQuery}` : ""}`;
  const todayQuery = new URLSearchParams(viewQuery);
  todayQuery.set("view", "today");
  const todayHref = `/contacts?${todayQuery}`;

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-primary">Contacts</h1>
          <p className="text-muted-foreground">
            {showToday
              ? "Who to contact: follow-ups, birthdays, home anniversaries, and new leads."
              : "Board view of status groups, types, tags, notes, linked properties, relationships, and follow-up. Open a row for the full record."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AddContactPanel groups={groups} crmFieldsReady={crmFieldsReady} />
          <ImportContactsPanel />
          <Button asChild variant="outline">
            <Link href={showArchived ? "/contacts" : "/contacts?archived=1"}>
              {showArchived ? "Active contacts" : "Archived contacts"}
            </Link>
          </Button>
        </div>
      </div>

      {!crmFieldsReady ? (
        <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm">
          Types, source, birthday, home anniversary, and tier need the new contact fields. Run the SQL
          from this change, then refresh.
        </p>
      ) : null}

      <div className="grid gap-2 rounded-lg border border-[#d0d4e4] bg-white px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={boardHref}
            className={`rounded-md px-3 py-1 text-sm font-semibold ${
              showToday ? "border border-border bg-card text-foreground" : "bg-primary text-primary-foreground"
            }`}
          >
            Main table
          </Link>
          <Link
            href={todayHref}
            className={`rounded-md px-3 py-1 text-sm font-semibold ${
              showToday ? "bg-primary text-primary-foreground" : "border border-border bg-card text-foreground"
            }`}
          >
            Today
          </Link>
        </div>
        <form className="grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_repeat(4,minmax(0,1fr))_auto]">
          {showArchived ? <input type="hidden" name="archived" value="1" /> : null}
          {showToday ? <input type="hidden" name="view" value="today" /> : null}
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
          <Select name="type" defaultValue={params.type ?? ""} className="h-9" aria-label="Filter by type">
            <option value="">All types</option>
            {CONTACT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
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
          <Select name="tier" defaultValue={params.tier ?? ""} className="h-9" aria-label="Filter by tier">
            <option value="">All tiers</option>
            {CONTACT_TIERS.map((tier) => (
              <option key={tier} value={tier}>
                Tier {tier}
              </option>
            ))}
          </Select>
          <Button type="submit" variant="outline" size="sm">
            Filter
          </Button>
        </form>
      </div>

      {showToday ? (
        <ContactsToday contacts={filtered} />
      ) : (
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
          crmFieldsReady={crmFieldsReady}
        />
      )}
    </div>
  );
}
