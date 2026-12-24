"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import {
  createContactOnBoard,
  updateContactField,
} from "@/lib/actions";
import {
  contactStatusColor,
  letterGroupColor,
} from "@/lib/board";
import { CONTACT_STATUSES } from "@/lib/constants";
import { formatGroupLabel } from "@/lib/groups";
import type { Contact, Group } from "@/lib/types";
import { formatDate, todayIso } from "@/lib/utils";
import { AddItemRow, BoardCell, GroupHeaderRow, StatusCell, TextCell } from "@/components/board/inline-editors";

const COLUMNS = [
  { key: "name", label: "Contact", width: "board-item-col" },
  { key: "status", label: "Status", width: "w-[9.5rem]" },
  { key: "phone", label: "Phone", width: "w-[9.5rem]" },
  { key: "email", label: "Email", width: "w-[13rem]" },
  { key: "last_touch", label: "Last touch", width: "w-[8.5rem]" },
  { key: "follow_up", label: "Follow-up", width: "w-[9.5rem]" },
  { key: "group", label: "Letter group", width: "w-[8.5rem]" },
  { key: "phone_2", label: "Phone 2", width: "w-[9.5rem]" },
  { key: "email_2", label: "Email 2", width: "w-[12rem]" },
] as const;

export function ContactsBoard({
  contacts,
  groups,
  hideEmptyGroups = false,
}: {
  contacts: Contact[];
  groups: Group[];
  hideEmptyGroups?: boolean;
}) {
  const router = useRouter();
  const today = todayIso();
  const sections = useMemo(() => {
    const grouped = groups.map((group, index) => ({
      id: group.id,
      name: formatGroupLabel(group.name),
      color: letterGroupColor(group.name, index),
      items: contacts.filter((contact) => contact.group_id === group.id),
    }));
    const ungrouped = {
      id: "ungrouped",
      name: "Ungrouped",
      color: "#676879",
      items: contacts.filter((contact) => !contact.group_id),
    };
    return [...grouped, ungrouped].filter((section) => !hideEmptyGroups || section.items.length > 0);
  }, [contacts, groups, hideEmptyGroups]);

  async function save(id: string, field: Parameters<typeof updateContactField>[1], value: string) {
    await updateContactField(id, field, value);
    router.refresh();
  }

  return (
    <div data-board className="overflow-hidden rounded-lg border border-[#d0d4e4] bg-[#f6f7fb]">
      <div className="overflow-x-auto">
        <table className="w-max min-w-full table-fixed border-collapse text-left">
          <colgroup>
            {COLUMNS.map((column) => (
              <col key={column.key} className={column.width} />
            ))}
          </colgroup>
          <thead>
            <tr className="bg-[#f6f7fb] text-xs font-semibold uppercase tracking-wide text-[#676879]">
              {COLUMNS.map((column, index) => (
                <th
                  key={column.key}
                  className={`h-9 border-b border-r border-[#e6e9ef] px-2 font-semibold last:border-r-0 ${column.width} ${
                    index === 0 ? "board-item-col sticky left-0 z-20 bg-[#f6f7fb] shadow-[1px_0_0_#e6e9ef]" : ""
                  }`}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sections.map((section) => (
              <ContactGroup
                key={section.id}
                section={section}
                groups={groups}
                today={today}
                onSave={save}
                onAdd={async (name) => {
                  await createContactOnBoard({
                    name,
                    groupId: section.id === "ungrouped" ? null : section.id,
                  });
                  router.refresh();
                }}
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
  groups,
  today,
  onSave,
  onAdd,
}: {
  section: { id: string; name: string; color: string; items: Contact[] };
  groups: Group[];
  today: string;
  onSave: (id: string, field: Parameters<typeof updateContactField>[1], value: string) => Promise<void>;
  onAdd: (name: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(true);

  return (
    <>
      <GroupHeaderRow
        colSpan={COLUMNS.length}
        color={section.color}
        open={open}
        name={section.name}
        count={section.items.length}
        onToggle={() => setOpen((value) => !value)}
      />
      {open
        ? section.items.map((contact) => {
            const overdue = Boolean(contact.follow_up_date && contact.follow_up_date < today);
            return (
              <tr key={contact.id} className="group hover:bg-[#f5f6f8]">
                <BoardCell sticky className="group-hover:bg-[#f5f6f8]">
                  <div
                    className="flex h-11 items-center"
                    style={{ boxShadow: `inset 6px 0 0 ${section.color}` }}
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
                </BoardCell>
                <BoardCell>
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
                </BoardCell>
                <BoardCell>
                  <TextCell
                    value={contact.phone ?? ""}
                    label={`Phone for ${contact.name}`}
                    type="tel"
                    onSave={(value) => onSave(contact.id, "phone", value)}
                  />
                </BoardCell>
                <BoardCell>
                  <TextCell
                    value={contact.email ?? ""}
                    label={`Email for ${contact.name}`}
                    type="email"
                    onSave={(value) => onSave(contact.id, "email", value)}
                  />
                </BoardCell>
                <BoardCell>
                  <TextCell
                    value={contact.last_touch ?? ""}
                    label={`Last touch for ${contact.name}`}
                    type="date"
                    display={contact.last_touch ? formatDate(contact.last_touch) : undefined}
                    onSave={(value) => onSave(contact.id, "last_touch", value)}
                  />
                </BoardCell>
                <BoardCell>
                  <TextCell
                    value={contact.follow_up_date ?? ""}
                    label={`Follow-up for ${contact.name}`}
                    type="date"
                    display={
                      contact.follow_up_date ? (
                        <span className={overdue ? "font-semibold text-[#e2445c]" : undefined}>
                          {formatDate(contact.follow_up_date)}
                          {overdue ? " · Overdue" : ""}
                        </span>
                      ) : undefined
                    }
                    onSave={(value) => onSave(contact.id, "follow_up_date", value)}
                  />
                </BoardCell>
                <BoardCell>
                  <StatusCell
                    value={contact.group_id ?? ""}
                    label={`Letter group for ${contact.name}`}
                    options={[
                      { value: "", label: "Ungrouped", color: "#676879" },
                      ...groups.map((group, index) => ({
                        value: group.id,
                        label: formatGroupLabel(group.name),
                        color: letterGroupColor(group.name, index),
                      })),
                    ]}
                    onSave={(value) => onSave(contact.id, "group_id", value)}
                  />
                </BoardCell>
                <BoardCell>
                  <TextCell
                    value={contact.phone_2 ?? ""}
                    label={`Second phone for ${contact.name}`}
                    type="tel"
                    onSave={(value) => onSave(contact.id, "phone_2", value)}
                  />
                </BoardCell>
                <BoardCell>
                  <TextCell
                    value={contact.email_2 ?? ""}
                    label={`Second email for ${contact.name}`}
                    type="email"
                    onSave={(value) => onSave(contact.id, "email_2", value)}
                  />
                </BoardCell>
              </tr>
            );
          })
        : null}
      {open ? (
        <AddItemRow
          colSpan={COLUMNS.length}
          placeholder="+ Add contact"
          accent={section.color}
          onAdd={onAdd}
        />
      ) : null}
    </>
  );
}
