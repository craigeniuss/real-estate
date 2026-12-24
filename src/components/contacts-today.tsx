import Link from "next/link";
import { daysUntilMonthDay, isNewLead, monthDayOccursWithin } from "@/lib/contact-crm";
import type { ContactBoardItem } from "@/lib/types";
import { formatDate, todayIso } from "@/lib/utils";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function ContactTodayRow({
  contact,
  detail,
  when,
}: {
  contact: ContactBoardItem;
  detail: string;
  when?: string | null;
}) {
  return (
    <Link
      href={`/contacts/${contact.id}`}
      className="flex flex-col gap-1 rounded-md border border-border bg-card px-3 py-3 hover:bg-muted sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0">
        <p className="font-semibold">{contact.name}</p>
        <p className="text-sm text-muted-foreground">
          {detail}
          {contact.phone ? ` · ${contact.phone}` : ""}
          {contact.email ? ` · ${contact.email}` : ""}
        </p>
      </div>
      {when ? <span className="text-sm font-semibold text-primary">{when}</span> : null}
    </Link>
  );
}

export function ContactsToday({ contacts }: { contacts: ContactBoardItem[] }) {
  const today = todayIso();
  const followUps = contacts
    .filter((contact) => contact.follow_up_date && contact.follow_up_date <= today)
    .sort((a, b) => (a.follow_up_date ?? "").localeCompare(b.follow_up_date ?? ""));
  const birthdays = contacts
    .filter((contact) => monthDayOccursWithin(contact.birthday, today, 7))
    .sort(
      (a, b) =>
        (daysUntilMonthDay(a.birthday, today) ?? 99) - (daysUntilMonthDay(b.birthday, today) ?? 99),
    );
  const anniversaries = contacts
    .filter((contact) => monthDayOccursWithin(contact.home_anniversary, today, 7))
    .sort(
      (a, b) =>
        (daysUntilMonthDay(a.home_anniversary, today) ?? 99) -
        (daysUntilMonthDay(b.home_anniversary, today) ?? 99),
    );
  const newLeads = contacts
    .filter((contact) => isNewLead(contact, today))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Follow-ups due</CardTitle>
          <p className="text-sm text-muted-foreground">Due today or overdue.</p>
        </CardHeader>
        <CardContent className="grid gap-2">
          {followUps.length === 0 ? (
            <EmptyState title="No follow-ups due" detail="Set a next follow-up date on a contact." />
          ) : (
            followUps.map((contact) => (
              <ContactTodayRow
                key={contact.id}
                contact={contact}
                detail={`${contact.status}${contact.types.length ? ` · ${contact.types.join(", ")}` : ""}`}
                when={
                  contact.follow_up_date
                    ? `${formatDate(contact.follow_up_date)}${
                        contact.follow_up_date < today ? " · Overdue" : " · Today"
                      }`
                    : null
                }
              />
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Birthdays</CardTitle>
          <p className="text-sm text-muted-foreground">Today and the next 7 days.</p>
        </CardHeader>
        <CardContent className="grid gap-2">
          {birthdays.length === 0 ? (
            <EmptyState title="No birthdays this week" detail="Add a birthday on a contact record." />
          ) : (
            birthdays.map((contact) => {
              const days = daysUntilMonthDay(contact.birthday, today);
              return (
                <ContactTodayRow
                  key={contact.id}
                  contact={contact}
                  detail={days === 0 ? "Birthday today" : `Birthday in ${days} day${days === 1 ? "" : "s"}`}
                  when={formatDate(contact.birthday)}
                />
              );
            })
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Home anniversaries</CardTitle>
          <p className="text-sm text-muted-foreground">Today and the next 7 days.</p>
        </CardHeader>
        <CardContent className="grid gap-2">
          {anniversaries.length === 0 ? (
            <EmptyState
              title="No home anniversaries this week"
              detail="Add a home anniversary date on a contact record."
            />
          ) : (
            anniversaries.map((contact) => {
              const days = daysUntilMonthDay(contact.home_anniversary, today);
              return (
                <ContactTodayRow
                  key={contact.id}
                  contact={contact}
                  detail={
                    days === 0
                      ? "Home anniversary today"
                      : `Home anniversary in ${days} day${days === 1 ? "" : "s"}`
                  }
                  when={formatDate(contact.home_anniversary)}
                />
              );
            })
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>New leads</CardTitle>
          <p className="text-sm text-muted-foreground">Leads added in the last 14 days.</p>
        </CardHeader>
        <CardContent className="grid gap-2">
          {newLeads.length === 0 ? (
            <EmptyState
              title="No new leads"
              detail="Website inquiries and contacts typed Lead show up here."
            />
          ) : (
            newLeads.map((contact) => (
              <ContactTodayRow
                key={contact.id}
                contact={contact}
                detail={`${contact.source || "No source"} · ${contact.status}`}
                when={formatDate(contact.created_at.slice(0, 10))}
              />
            ))
          )}
        </CardContent>
      </Card>

      <div className="lg:col-span-2 flex flex-wrap gap-2">
        <Badge className="border-border bg-muted text-foreground">{followUps.length} follow-ups</Badge>
        <Badge className="border-border bg-muted text-foreground">{birthdays.length} birthdays</Badge>
        <Badge className="border-border bg-muted text-foreground">
          {anniversaries.length} anniversaries
        </Badge>
        <Badge className="border-border bg-muted text-foreground">{newLeads.length} new leads</Badge>
      </div>
    </div>
  );
}
