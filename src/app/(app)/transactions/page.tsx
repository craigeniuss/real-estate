import Link from "next/link";
import { listTransactionDeadlines, listTransactions } from "@/lib/transaction-data";
import {
  TRANSACTION_STAGES,
  TRANSACTION_STAGE_LABELS,
  TRANSACTION_STAGE_STYLES,
} from "@/lib/transactions";
import { formatDate, todayIso } from "@/lib/utils";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function TransactionsPage() {
  const [{ ready, items }, deadlines] = await Promise.all([
    listTransactions(),
    listTransactionDeadlines(),
  ]);
  const today = todayIso();
  const active = items.filter((item) => item.stage !== "closed");
  const closed = items.filter((item) => item.stage === "closed");
  const missed = deadlines.filter((item) => item.overdue);
  const dueSoon = deadlines.filter((item) => !item.overdue && item.date <= addDays(today, 7));

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-primary">Transactions</h1>
          <p className="text-muted-foreground">
            Active deals, stage checklists, and missed deadlines.
          </p>
        </div>
        <Button asChild>
          <Link href="/transactions/new">New transaction</Link>
        </Button>
      </div>

      {!ready ? (
        <Card>
          <CardHeader>
            <CardTitle>Setup needed</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Transaction tables are not in this database yet. Run the SQL from this change, then
              refresh.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {ready ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Active" value={String(active.length)} />
            <Stat label="Missed deadlines" value={String(missed.length)} />
            <Stat label="Due in 7 days" value={String(dueSoon.length)} />
            <Stat label="Closed" value={String(closed.length)} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Missed deadlines</CardTitle>
              <p className="text-sm text-muted-foreground">
                Dates that already passed on an open transaction or unfinished checklist item.
              </p>
            </CardHeader>
            <CardContent className="grid gap-2">
              {missed.length === 0 ? (
                <EmptyState title="No missed deadlines" detail="Overdue dates show up here first." />
              ) : (
                missed.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="flex flex-col rounded-md border border-foreground bg-muted px-3 py-2 hover:bg-card sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-semibold">{item.title}</p>
                      <p className="text-sm text-muted-foreground">{item.label}</p>
                    </div>
                    <span className="text-sm font-semibold">{formatDate(item.date)} · missed</span>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {TRANSACTION_STAGES.filter((stage) => stage !== "closed").map((stage) => {
              const count = active.filter((item) => item.stage === stage).length;
              return (
                <Card key={stage}>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">{TRANSACTION_STAGE_LABELS[stage]}</p>
                    <p className="mt-1 font-serif text-3xl text-primary">{count}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <section className="grid gap-3">
            <h2 className="font-serif text-2xl text-primary">Active transactions</h2>
            {active.length === 0 ? (
              <EmptyState
                title="No active transactions"
                detail="Create a transaction from a contact or listing to track deadlines."
              />
            ) : (
              active.map((item) => (
                <Link
                  key={item.id}
                  href={`/transactions/${item.id}`}
                  className="rounded-xl border border-border bg-card px-4 py-3 hover:bg-muted"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-semibold">{item.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {[item.contact_name, item.property_address].filter(Boolean).join(" · ") ||
                          "No contact or listing"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className={TRANSACTION_STAGE_STYLES[item.stage]}>
                        {TRANSACTION_STAGE_LABELS[item.stage]}
                      </Badge>
                      {item.missed_count > 0 ? (
                        <Badge className="border-foreground bg-foreground text-background">
                          {item.missed_count} missed
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Next date {formatDate(item.next_deadline)}
                  </p>
                </Link>
              ))
            )}
          </section>

          {closed.length > 0 ? (
            <section className="grid gap-3">
              <h2 className="font-serif text-2xl text-primary">Closed</h2>
              {closed.map((item) => (
                <Link
                  key={item.id}
                  href={`/transactions/${item.id}`}
                  className="rounded-xl border border-border bg-card px-4 py-3 hover:bg-muted"
                >
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-sm text-muted-foreground">
                    Closed {formatDate(item.home_anniversary ?? item.closing_date)}
                    {item.contact_name ? ` · ${item.contact_name}` : ""}
                  </p>
                </Link>
              ))}
            </section>
          ) : null}
        </>
      ) : null}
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
