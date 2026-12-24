"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ExternalLink, GripVertical } from "lucide-react";
import {
  createBoardColumn,
  createContactOnBoard,
  setContactProperties,
  setContactRelationships,
  setContactTags,
  setContactTypes,
  updateBoardColumnValue,
  updateContactBoardNote,
  updateContactField,
} from "@/lib/actions";
import { contactStatusColor, customColumnKey, type BoardColumnType } from "@/lib/board";
import { CONTACT_STATUSES, CONTACT_TIERS, type ContactStatus } from "@/lib/constants";
import type { BoardCustomColumn, ContactBoardItem } from "@/lib/types";
import { formatDate, todayIso } from "@/lib/utils";
import {
  AddColumnHeader,
  AddItemRow,
  BoardCell,
  GroupHeaderRow,
  LinkPickerCell,
  NotesCell,
  StatusCell,
  TextCell,
} from "@/components/board/inline-editors";
import { CustomColumnCell } from "@/components/board/custom-column-cell";
import { ContactTagsCell } from "@/components/contact-tags-cell";
import { ContactTypesCell } from "@/components/contact-types-cell";

const COLUMN_STORAGE_KEY = "investable.contacts.board.columns";

const DEFAULT_COLUMNS = [
  { key: "name", label: "Contact", width: "board-item-col" },
  { key: "status", label: "Status", width: "w-[11rem]" },
  { key: "types", label: "Types", width: "w-[16rem]" },
  { key: "notes", label: "Notes", width: "w-[14rem]" },
  { key: "tags", label: "Tags", width: "w-[14rem]" },
  { key: "properties", label: "Properties", width: "w-[16rem]" },
  { key: "relationships", label: "Relationships", width: "w-[14rem]" },
  { key: "phone", label: "Phone", width: "w-[9.5rem]" },
  { key: "email", label: "Email", width: "w-[13rem]" },
  { key: "last_touch", label: "Last touch", width: "w-[8.5rem]" },
  { key: "follow_up", label: "Follow-up", width: "w-[9.5rem]" },
  { key: "source", label: "Source", width: "w-[10rem]" },
  { key: "birthday", label: "Birthday", width: "w-[9.5rem]" },
  { key: "home_anniversary", label: "Home anniversary", width: "w-[11rem]" },
  { key: "tier", label: "Tier", width: "w-[7rem]" },
  { key: "phone_2", label: "Phone 2", width: "w-[9.5rem]" },
  { key: "email_2", label: "Email 2", width: "w-[12rem]" },
] as const;

type ColumnKey = (typeof DEFAULT_COLUMNS)[number]["key"] | `custom:${string}`;
type Column = {
  key: ColumnKey;
  label: string;
  width: string;
  customId?: string;
  customType?: BoardColumnType;
};

function allColumns(customColumns: BoardCustomColumn[]): Column[] {
  return [
    ...DEFAULT_COLUMNS,
    ...customColumns.map((column) => ({
      key: customColumnKey(column.id) as ColumnKey,
      label: column.name,
      width: "w-[10rem]",
      customId: column.id,
      customType: column.type,
    })),
  ];
}

function columnsFromOrder(order: string[], customColumns: BoardCustomColumn[]): Column[] {
  const available = allColumns(customColumns);
  const seen = new Set<string>();
  const next: Column[] = [];
  for (const key of order) {
    const column = available.find((item) => item.key === key);
    if (!column || seen.has(key)) continue;
    seen.add(key);
    next.push(column);
  }
  for (const column of available) {
    if (!seen.has(column.key)) next.push(column);
  }
  return next;
}

const DEFAULT_COLUMN_ORDER = JSON.stringify(DEFAULT_COLUMNS.map((column) => column.key));
let cachedColumnOrder = DEFAULT_COLUMN_ORDER;
let cachedColumnKeys: string[] = DEFAULT_COLUMNS.map((column) => column.key);

function subscribeColumnOrder(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("investable-contacts-columns", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("investable-contacts-columns", onStoreChange);
  };
}

function getColumnOrderSnapshot() {
  const stored = window.localStorage.getItem(COLUMN_STORAGE_KEY) ?? DEFAULT_COLUMN_ORDER;
  if (stored !== cachedColumnOrder) {
    cachedColumnOrder = stored;
    try {
      const parsed = JSON.parse(stored) as unknown;
      cachedColumnKeys =
        Array.isArray(parsed) && parsed.every((item) => typeof item === "string")
          ? parsed
          : DEFAULT_COLUMNS.map((column) => column.key);
    } catch {
      cachedColumnKeys = DEFAULT_COLUMNS.map((column) => column.key);
    }
  }
  return cachedColumnKeys;
}

function getServerColumnOrderSnapshot() {
  return cachedColumnKeys;
}

export function ContactsBoard({
  contacts,
  properties,
  allContacts,
  hideEmptyGroups = false,
  linksReady = true,
  customColumns = [],
  customValues = {},
  customFileUrls = {},
  customColumnsReady = true,
  customColumnTypesReady = true,
  tagsReady = true,
  tagOptions = [],
  crmFieldsReady = true,
}: {
  contacts: ContactBoardItem[];
  properties: { id: string; address: string }[];
  allContacts: { id: string; name: string }[];
  hideEmptyGroups?: boolean;
  linksReady?: boolean;
  customColumns?: BoardCustomColumn[];
  customValues?: Record<string, Record<string, string>>;
  customFileUrls?: Record<string, Record<string, string>>;
  customColumnsReady?: boolean;
  customColumnTypesReady?: boolean;
  tagsReady?: boolean;
  tagOptions?: string[];
  crmFieldsReady?: boolean;
}) {
  const router = useRouter();
  const today = todayIso();
  const storedOrder = useSyncExternalStore(
    subscribeColumnOrder,
    getColumnOrderSnapshot,
    getServerColumnOrderSnapshot,
  );
  const columns = useMemo(
    () => columnsFromOrder(storedOrder, customColumns),
    [storedOrder, customColumns],
  );
  const tableColumns = columns.length + 1;
  const [dragKey, setDragKey] = useState<ColumnKey | null>(null);

  function persist(next: Column[]) {
    window.localStorage.setItem(
      COLUMN_STORAGE_KEY,
      JSON.stringify(next.map((column) => column.key)),
    );
    window.dispatchEvent(new Event("investable-contacts-columns"));
  }

  function moveColumn(from: string, to: string) {
    if (from === to) return;
    const next = [...columns];
    const fromIndex = next.findIndex((column) => column.key === from);
    const toIndex = next.findIndex((column) => column.key === to);
    if (fromIndex < 0 || toIndex < 0) return;
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    persist(next);
  }

  const sections = useMemo(() => {
    const followUps = contacts.filter(
      (contact) => contact.follow_up_date && contact.follow_up_date <= today,
    );
    const statusSections = CONTACT_STATUSES.map((status) => ({
      id: status,
      name: status,
      color: contactStatusColor(status),
      kind: "status" as const,
      items: contacts.filter((contact) => contact.status === status),
    })).filter((section) => !hideEmptyGroups || section.items.length > 0);
    const followUpSection =
      followUps.length === 0 && hideEmptyGroups
        ? []
        : [
            {
              id: "today-follow-up",
              name: "Today's Follow-up",
              color: "#e2445c",
              kind: "followup" as const,
              items: followUps,
            },
          ];
    return [...followUpSection, ...statusSections];
  }, [contacts, hideEmptyGroups, today]);

  async function save(id: string, field: Parameters<typeof updateContactField>[1], value: string) {
    await updateContactField(id, field, value);
    router.refresh();
  }

  return (
    <div data-board className="overflow-hidden rounded-lg border border-[#d0d4e4] bg-[#f6f7fb]">
      {!linksReady ? (
        <p className="border-b border-[#d0d4e4] bg-white px-3 py-2 text-sm text-[#676879]">
          Property and relationship links need the new contact link tables. Run the SQL from this
          change, then refresh.
        </p>
      ) : null}
      {!customColumnsReady ? (
        <p className="border-b border-[#d0d4e4] bg-white px-3 py-2 text-sm text-[#676879]">
          Extra columns need the new board column tables. Run the SQL from this change, then refresh.
        </p>
      ) : null}
      {customColumnsReady && !customColumnTypesReady ? (
        <p className="border-b border-[#d0d4e4] bg-white px-3 py-2 text-sm text-[#676879]">
          Column types need the new board column SQL. Existing text columns still work. Run the SQL
          from this change, then refresh.
        </p>
      ) : null}
      {!tagsReady ? (
        <p className="border-b border-[#d0d4e4] bg-white px-3 py-2 text-sm text-[#676879]">
          Tags need the new contact tag table. Run the SQL from this change, then refresh.
        </p>
      ) : null}
      {!crmFieldsReady ? (
        <p className="border-b border-[#d0d4e4] bg-white px-3 py-2 text-sm text-[#676879]">
          Types, source, birthday, home anniversary, and tier need the new contact fields. Run the SQL
          from this change, then refresh.
        </p>
      ) : null}
      <p className="border-b border-[#e6e9ef] px-3 py-2 text-xs text-[#676879]">
        Drag a column header to change the board order.
      </p>
      <div className="overflow-x-auto">
        <table className="w-max min-w-full table-fixed border-collapse text-left">
          <colgroup>
            {columns.map((column) => (
              <col key={column.key} className={column.width} />
            ))}
            <col className="w-[10rem]" />
          </colgroup>
          <thead>
            <tr className="bg-[#f6f7fb] text-xs font-semibold uppercase tracking-wide text-[#676879]">
              {columns.map((column, index) => (
                <th
                  key={column.key}
                  draggable
                  onDragStart={() => setDragKey(column.key)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => {
                    if (dragKey) moveColumn(dragKey, column.key);
                    setDragKey(null);
                  }}
                  onDragEnd={() => setDragKey(null)}
                  className={`h-9 cursor-grab border-b border-r border-[#e6e9ef] px-2 font-semibold last:border-r-0 ${column.width} ${
                    column.key === "name" ? "board-item-col" : ""
                  } ${
                    index === 0 ? "sticky left-0 z-20 overflow-hidden bg-[#f6f7fb] shadow-[1px_0_0_#e6e9ef]" : ""
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    <GripVertical className="h-3.5 w-3.5 text-[#c5c7d0]" aria-hidden />
                    {column.label}
                    {index > 0 ? (
                      <button
                        type="button"
                        className="rounded px-1 text-[10px] text-[#676879] hover:bg-[#e6e9ef]"
                        aria-label={`Move ${column.label} left`}
                        onClick={(event) => {
                          event.stopPropagation();
                          moveColumn(column.key, columns[index - 1].key);
                        }}
                      >
                        ←
                      </button>
                    ) : null}
                    {index < columns.length - 1 ? (
                      <button
                        type="button"
                        className="rounded px-1 text-[10px] text-[#676879] hover:bg-[#e6e9ef]"
                        aria-label={`Move ${column.label} right`}
                        onClick={(event) => {
                          event.stopPropagation();
                          moveColumn(column.key, columns[index + 1].key);
                        }}
                      >
                        →
                      </button>
                    ) : null}
                  </span>
                </th>
              ))}
              <AddColumnHeader
                ready={customColumnsReady}
                typesReady={customColumnTypesReady}
                onAdd={async (name, type) => {
                  const created = await createBoardColumn("contacts", name, type);
                  persist([
                    ...columns,
                    {
                      key: customColumnKey(created.id) as ColumnKey,
                      label: created.name,
                      width: "w-[10rem]",
                      customId: created.id,
                      customType: created.type,
                    },
                  ]);
                  router.refresh();
                }}
              />
            </tr>
          </thead>
          <tbody>
            {sections.map((section) => (
              <ContactGroup
                key={section.id}
                section={section}
                columns={columns}
                customValues={customValues}
                customFileUrls={customFileUrls}
                properties={properties}
                allContacts={allContacts}
                tagsReady={tagsReady}
                tagOptions={tagOptions}
                crmFieldsReady={crmFieldsReady}
                today={today}
                tableColumns={tableColumns}
                onSave={save}
                onCustomSave={async (contactId, columnId, value) => {
                  await updateBoardColumnValue("contacts", columnId, contactId, value);
                  router.refresh();
                }}
                onRefresh={() => router.refresh()}
                onAdd={
                  section.kind === "status"
                    ? async (name) => {
                        await createContactOnBoard({
                          name,
                          status: section.id as ContactStatus,
                        });
                        router.refresh();
                      }
                    : undefined
                }
              />
            ))}
          </tbody>
        </table>
      </div>
      {contacts.length === 0 && hideEmptyGroups ? (
        <p className="px-4 py-6 text-sm text-[#676879]">No contacts match this board filter.</p>
      ) : null}
    </div>
  );
}

function ContactGroup({
  section,
  columns,
  customValues,
  customFileUrls,
  properties,
  allContacts,
  tagsReady,
  tagOptions,
  crmFieldsReady,
  today,
  tableColumns,
  onSave,
  onCustomSave,
  onRefresh,
  onAdd,
}: {
  section: {
    id: string;
    name: string;
    color: string;
    kind: "status" | "followup";
    items: ContactBoardItem[];
  };
  columns: Column[];
  customValues: Record<string, Record<string, string>>;
  customFileUrls: Record<string, Record<string, string>>;
  properties: { id: string; address: string }[];
  allContacts: { id: string; name: string }[];
  tagsReady: boolean;
  tagOptions: string[];
  crmFieldsReady: boolean;
  today: string;
  tableColumns: number;
  onSave: (id: string, field: Parameters<typeof updateContactField>[1], value: string) => Promise<void>;
  onCustomSave: (contactId: string, columnId: string, value: string) => Promise<void>;
  onRefresh: () => void;
  onAdd?: (name: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(true);

  return (
    <>
      <GroupHeaderRow
        colSpan={tableColumns}
        color={section.color}
        open={open}
        name={section.name}
        count={section.items.length}
        onToggle={() => setOpen((value) => !value)}
      />
      {open
        ? section.items.map((contact) => (
            <ContactRow
              key={`${section.id}-${contact.id}`}
              contact={contact}
              columns={columns}
              customValues={customValues[contact.id] ?? {}}
              customFileUrls={customFileUrls[contact.id] ?? {}}
              properties={properties}
              allContacts={allContacts}
              tagsReady={tagsReady}
              tagOptions={tagOptions}
              crmFieldsReady={crmFieldsReady}
              today={today}
              color={section.color}
              onSave={onSave}
              onCustomSave={onCustomSave}
              onRefresh={onRefresh}
            />
          ))
        : null}
      {open && onAdd ? (
        <AddItemRow
          colSpan={tableColumns}
          placeholder="+ Add contact"
          accent={section.color}
          onAdd={onAdd}
        />
      ) : null}
    </>
  );
}

function ContactRow({
  contact,
  columns,
  customValues,
  customFileUrls,
  properties,
  allContacts,
  tagsReady,
  tagOptions,
  crmFieldsReady,
  today,
  color,
  onSave,
  onCustomSave,
  onRefresh,
}: {
  contact: ContactBoardItem;
  columns: Column[];
  customValues: Record<string, string>;
  customFileUrls: Record<string, string>;
  properties: { id: string; address: string }[];
  allContacts: { id: string; name: string }[];
  tagsReady: boolean;
  tagOptions: string[];
  crmFieldsReady: boolean;
  today: string;
  color: string;
  onSave: (id: string, field: Parameters<typeof updateContactField>[1], value: string) => Promise<void>;
  onCustomSave: (contactId: string, columnId: string, value: string) => Promise<void>;
  onRefresh: () => void;
}) {
  const overdue = Boolean(contact.follow_up_date && contact.follow_up_date < today);
  const dueToday = contact.follow_up_date === today;

  return (
    <tr className="group hover:bg-[#f5f6f8]">
      {columns.map((column, index) => {
        const sticky = index === 0;
        return (
          <BoardCell
            key={column.key}
            sticky={sticky}
            itemCol={column.key === "name"}
            className={`${sticky ? "group-hover:bg-[#f5f6f8]" : ""} ${column.width}`}
          >
            {column.key === "name" ? (
              <div
                className="flex h-11 items-center"
                style={{ boxShadow: `inset 6px 0 0 ${color}` }}
              >
                <div className="min-w-0 flex-1 pl-1">
                  <TextCell
                    value={contact.name}
                    label={`Name for ${contact.name}`}
                    onSave={(value) => onSave(contact.id, "name", value)}
                  />
                </div>
                <Link
                  href={`/contacts/${contact.id}`}
                  className="mr-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#676879] hover:bg-[#e6e9ef] hover:text-[#323338]"
                  aria-label={`Open ${contact.name}`}
                >
                  <ExternalLink className="h-4 w-4" />
                </Link>
              </div>
            ) : null}
            {column.key === "types" ? (
              <ContactTypesCell
                label={`Types for ${contact.name}`}
                types={contact.types}
                ready={crmFieldsReady}
                onSave={async (types) => {
                  await setContactTypes(contact.id, types);
                  onRefresh();
                }}
              />
            ) : null}
            {column.key === "status" ? (
              <StatusCell
                value={contact.status}
                label={`Status for ${contact.name}`}
                options={CONTACT_STATUSES.map((status) => ({
                  value: status,
                  label: status,
                  color: contactStatusColor(status),
                }))}
                onSave={(value) => onSave(contact.id, "status", value)}
              />
            ) : null}
            {column.key === "notes" ? (
              <NotesCell
                value={contact.latest_note ?? contact.notes ?? ""}
                count={contact.note_count}
                label={`Notes for ${contact.name}`}
                onSave={async (value) => {
                  await updateContactBoardNote(contact.id, value);
                  onRefresh();
                }}
              />
            ) : null}
            {column.key === "tags" ? (
              <ContactTagsCell
                label={`Tags for ${contact.name}`}
                tags={contact.tags}
                options={tagOptions}
                ready={tagsReady}
                onSave={async (tags) => {
                  await setContactTags(contact.id, tags);
                  onRefresh();
                }}
              />
            ) : null}
            {column.key === "properties" ? (
              <LinkPickerCell
                label={`Properties for ${contact.name}`}
                selectedIds={contact.properties.map((item) => item.id)}
                options={properties.map((property) => ({
                  id: property.id,
                  label: property.address,
                }))}
                onSave={async (ids) => {
                  await setContactProperties(contact.id, ids);
                  onRefresh();
                }}
              />
            ) : null}
            {column.key === "relationships" ? (
              <LinkPickerCell
                label={`Relationships for ${contact.name}`}
                selectedIds={contact.relationships.map((item) => item.contact_id)}
                options={allContacts
                  .filter((item) => item.id !== contact.id)
                  .map((item) => ({ id: item.id, label: item.name }))}
                onSave={async (ids) => {
                  await setContactRelationships(
                    contact.id,
                    ids.map((relatedId) => ({
                      contactId: relatedId,
                      relationship:
                        contact.relationships.find((item) => item.contact_id === relatedId)
                          ?.relationship ?? "Related",
                    })),
                  );
                  onRefresh();
                }}
              />
            ) : null}
            {column.key === "phone" ? (
              <TextCell
                value={contact.phone ?? ""}
                label={`Phone for ${contact.name}`}
                type="tel"
                onSave={(value) => onSave(contact.id, "phone", value)}
              />
            ) : null}
            {column.key === "email" ? (
              <TextCell
                value={contact.email ?? ""}
                label={`Email for ${contact.name}`}
                type="email"
                onSave={(value) => onSave(contact.id, "email", value)}
              />
            ) : null}
            {column.key === "last_touch" ? (
              <TextCell
                value={contact.last_touch ?? ""}
                label={`Last touch for ${contact.name}`}
                type="date"
                display={contact.last_touch ? formatDate(contact.last_touch) : undefined}
                onSave={(value) => onSave(contact.id, "last_touch", value)}
              />
            ) : null}
            {column.key === "follow_up" ? (
              <TextCell
                value={contact.follow_up_date ?? ""}
                label={`Follow-up for ${contact.name}`}
                type="date"
                display={
                  contact.follow_up_date ? (
                    <span className={overdue || dueToday ? "font-semibold text-[#e2445c]" : undefined}>
                      {formatDate(contact.follow_up_date)}
                      {overdue ? " · Overdue" : dueToday ? " · Today" : ""}
                    </span>
                  ) : undefined
                }
                onSave={(value) => onSave(contact.id, "follow_up_date", value)}
              />
            ) : null}
            {column.key === "source" ? (
              crmFieldsReady ? (
                <TextCell
                  value={contact.source ?? ""}
                  label={`Source for ${contact.name}`}
                  onSave={(value) => onSave(contact.id, "source", value)}
                />
              ) : null
            ) : null}
            {column.key === "birthday" ? (
              crmFieldsReady ? (
                <TextCell
                  value={contact.birthday ?? ""}
                  label={`Birthday for ${contact.name}`}
                  type="date"
                  display={contact.birthday ? formatDate(contact.birthday) : undefined}
                  onSave={(value) => onSave(contact.id, "birthday", value)}
                />
              ) : null
            ) : null}
            {column.key === "home_anniversary" ? (
              crmFieldsReady ? (
                <TextCell
                  value={contact.home_anniversary ?? ""}
                  label={`Home anniversary for ${contact.name}`}
                  type="date"
                  display={contact.home_anniversary ? formatDate(contact.home_anniversary) : undefined}
                  onSave={(value) => onSave(contact.id, "home_anniversary", value)}
                />
              ) : null
            ) : null}
            {column.key === "tier" ? (
              crmFieldsReady ? (
                <StatusCell
                  value={contact.tier ?? ""}
                  label={`Tier for ${contact.name}`}
                  options={[
                    { value: "", label: "No tier", color: "#c4c4c4" },
                    ...CONTACT_TIERS.map((tier) => ({
                      value: tier,
                      label: tier,
                      color: tier === "A" ? "#00c875" : tier === "B" ? "#fdab3d" : "#579bfc",
                    })),
                  ]}
                  onSave={(value) => onSave(contact.id, "tier", value)}
                />
              ) : null
            ) : null}
            {column.key === "phone_2" ? (
              <TextCell
                value={contact.phone_2 ?? ""}
                label={`Second phone for ${contact.name}`}
                type="tel"
                onSave={(value) => onSave(contact.id, "phone_2", value)}
              />
            ) : null}
            {column.key === "email_2" ? (
              <TextCell
                value={contact.email_2 ?? ""}
                label={`Second email for ${contact.name}`}
                type="email"
                onSave={(value) => onSave(contact.id, "email_2", value)}
              />
            ) : null}
            {column.customId ? (
              <CustomColumnCell
                type={column.customType ?? "text"}
                value={customValues[column.customId] ?? ""}
                label={`${column.label} for ${contact.name}`}
                columnId={column.customId}
                rowId={contact.id}
                fileUrl={customFileUrls[column.customId]}
                onSave={(value) => onCustomSave(contact.id, column.customId as string, value)}
              />
            ) : null}
          </BoardCell>
        );
      })}
      <BoardCell className="bg-white" />
    </tr>
  );
}
