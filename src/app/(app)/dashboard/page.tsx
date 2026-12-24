import Link from "next/link";
import { PROPERTY_STAGES, STAGE_LABELS } from "@/lib/constants";
import { runDueAutomations } from "@/lib/automations";
import { TRANSACTION_STAGE_LABELS } from "@/lib/transactions";
import { listContacts, listNotifications, listProperties, listRecentPageViews } from "@/lib/data";
import { listTransactionDeadlines, listTransactions } from "@/lib/transaction-data";
import { EmptyState } from "@/components/empty-state";
import { formatCurrency, formatDate, todayIso } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function DashboardPage() {
  await runDueAutomations().catch(() => null);
  const [contacts, properties, notifications, views, transactions, transactionDeadlines] = await Promise.all([
    listContacts(),
    listProperties(),
    listNotifications(),
    listRecentPageViews(),
    listTransactions(),
    listTransactionDeadlines(),
  ]);
  const missedTransactionDeadlines = transactionDeadlines.filter((item) => item.overdue);
  const activeTransactions = transactions.items.filter((item) => item.stage !== "closed");
  const today = todayIso();
  const followUps = contacts
    .filter((contact) => contact.follow_up_date && contact.follow_up_date <= addDays(today, 7))
    .sort((a, b) => (a.follow_up_date ?? "").localeCompare(b.follow_up_date ?? ""));
  const overdueCount = followUps.filter(
    (contact) => (contact.follow_up_date ?? "") < today,
  ).length;
  const activeListings = properties.filter((property) =>
    ["coming soon", "active", "negotiation"].includes(property.stage),
  ).length;
  const underContract = properties.filter((property) =>
    ["under contract", "closing"].includes(property.stage),
  ).length;
  const dueToday = contacts.filter((contact) => contact.follow_up_date === today).length;

  const activity = [
    ...contacts.map((contact) => ({
      id: `c-${contact.id}`,
      href: `/contacts/${contact.id}`,
      label: contact.name,
      detail: `Contact · ${contact.status}`,
      at: contact.updated_at,
    })),
    ...properties.map((property) => ({
      id: `p-${property.id}`,
      href: `/properties/${property.id}`,
      label: property.address,
      detail: `Property · ${STAGE_LABELS[property.stage]}`,
      at: property.updated_at,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-serif text-3xl text-primary">Dashboard</h1>
        <p className="text-muted-foreground">Follow-ups, pipeline, and recent movement.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Contacts" value={String(contacts.length)} />
        <Stat label="Follow-ups today" value={String(dueToday)} />
        <Stat label="Active listings" value={String(activeListings)} />
        <Stat label="Under contract" value={String(underContract)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Follow-ups due</CardTitle>
            <p className="text-sm text-muted-foreground">
              {overdueCount} overdue · {followUps.length - overdueCount} due in the next 7 days
            </p>
          </CardHeader>
          <CardContent className="grid gap-3">
            {followUps.length === 0 ? (
              <EmptyState title="No upcoming follow-ups" detail="Set a follow-up date on a contact to see it here." />
            ) : (
              followUps.map((contact) => {
                const overdue = (contact.follow_up_date ?? "") < today;
                return (
                  <Link
                    key={contact.id}
                    href={`/contacts/${contact.id}`}
                    className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 hover:bg-muted"
                  >
                    <div>
                      <p className="font-semibold">{contact.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {contact.status} · {overdue ? "Overdue" : "Due soon"}
                      </p>
                    </div>
                    <span className={`text-sm font-semibold ${overdue ? "text-danger" : ""}`}>
                      {formatDate(contact.follow_up_date)}
                    </span>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Properties by stage</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {PROPERTY_STAGES.map((stage) => {
              const count = properties.filter((property) => property.stage === stage).length;
              return (
                <div key={stage} className="flex items-center justify-between text-sm">
                  <span>{STAGE_LABELS[stage]}</span>
                  <Badge className="border-border bg-muted text-foreground">{count}</Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          {activity.length === 0 ? (
            <EmptyState title="No recent activity" detail="Contacts and properties show up here after they change." />
          ) : null}
          {activity.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="flex flex-col rounded-md px-2 py-2 hover:bg-muted sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-semibold">{item.label}</p>
                <p className="text-sm text-muted-foreground">{item.detail}</p>
              </div>
              <p className="text-sm text-muted-foreground">
                {new Date(item.at).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </p>
            </Link>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Lead notifications</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {notifications.length === 0 ? (
              <EmptyState title="No lead notifications" detail="Public inquiries appear here when a visitor submits the listing form." />
            ) : (
              notifications.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  href={item.href || "/notifications"}
                  className="rounded-md border border-border px-3 py-2 hover:bg-muted"
                >
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-sm text-muted-foreground">{item.body}</p>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent public page views</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {views.length === 0 ? (
              <EmptyState title="No public views yet" detail="Opening a public listing records a view here." />
            ) : (
              views.map((view) => (
                <div key={view.id} className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2">
                  <p className="font-semibold">{view.address}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(view.viewed_at).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Active transactions</CardTitle>
            <Link href="/transactions" className="text-sm font-semibold text-primary">
              Open transaction manager
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            {transactions.ready
              ? `${activeTransactions.length} active · ${missedTransactionDeadlines.length} missed deadlines`
              : "Run the transactions SQL to track deals here."}
          </p>
        </CardHeader>
        <CardContent className="grid gap-2">
          {!transactions.ready ? (
            <EmptyState
              title="Transactions not set up"
              detail="Missed deal deadlines appear here after the transactions SQL is applied."
            />
          ) : missedTransactionDeadlines.length === 0 && activeTransactions.length === 0 ? (
            <EmptyState
              title="No active transactions"
              detail="Create a transaction from a contact or listing."
            />
          ) : (
            <>
              {missedTransactionDeadlines.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="flex flex-col rounded-md border border-foreground bg-muted px-3 py-2 hover:bg-card sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-sm text-muted-foreground">{item.label} · missed</p>
                  </div>
                  <span className="text-sm font-semibold">{formatDate(item.date)}</span>
                </Link>
              ))}
              {activeTransactions.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  href={`/transactions/${item.id}`}
                  className="flex flex-col rounded-md border border-border px-3 py-2 hover:bg-muted sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    <p className="text-sm text-muted-foreground">{TRANSACTION_STAGE_LABELS[item.stage]}</p>
                  </div>
                  <span className="text-sm font-semibold">{formatDate(item.next_deadline)}</span>
                </Link>
              ))}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Transaction deadlines</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          {properties.every((property) =>
            !property.due_diligence_deadline &&
            !property.finance_deadline &&
            !property.appraisal_deadline &&
            !property.settlement_deadline,
          ) ? (
            <EmptyState title="No transaction deadlines" detail="Deadlines appear here once a property has them." />
          ) : null}
          {properties
            .flatMap((property) =>
              [
                ["Due diligence", property.due_diligence_deadline],
                ["Finance", property.finance_deadline],
                ["Appraisal", property.appraisal_deadline],
                ["Settlement", property.settlement_deadline],
              ]
                .filter(([, date]) => Boolean(date))
                .map(([label, date]) => ({
                  id: `${property.id}-${label}`,
                  href: `/properties/${property.id}`,
                  address: property.address,
                  label,
                  date: date as string,
                  price: property.price,
                })),
            )
            .sort((a, b) => a.date.localeCompare(b.date))
            .slice(0, 6)
            .map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex flex-col rounded-md border border-border px-3 py-2 hover:bg-muted sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold">{item.address}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.label} · {formatCurrency(item.price)}
                  </p>
                </div>
                <span className="text-sm font-semibold">{formatDate(item.date)}</span>
              </Link>
            ))}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-1 font-serif text-3xl text-primary">{value}</p>
      </CardContent>
    </Card>
  );
}

function addDays(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}
