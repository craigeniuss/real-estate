import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addTransactionNote,
  closeTransaction,
  toggleChecklistItem,
  updateTransactionDates,
  updateTransactionStage,
} from "@/lib/transaction-actions";
import {
  getTransaction,
  listTransactionChecklist,
  listTransactionNotes,
} from "@/lib/transaction-data";
import {
  TRANSACTION_DATE_FIELDS,
  TRANSACTION_STAGES,
  TRANSACTION_STAGE_LABELS,
  TRANSACTION_STAGE_STYLES,
} from "@/lib/transactions";
import { formatDate, todayIso } from "@/lib/utils";
import { Field } from "@/components/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default async function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const transaction = await getTransaction(id);
  if (!transaction) notFound();
  const [checklist, notes] = await Promise.all([
    listTransactionChecklist(id),
    listTransactionNotes(id),
  ]);
  const today = todayIso();

  async function saveDates(formData: FormData) {
    "use server";
    await updateTransactionDates(id, formData);
  }

  async function changeStage(formData: FormData) {
    "use server";
    await updateTransactionStage(id, formData);
  }

  async function addNote(formData: FormData) {
    "use server";
    await addTransactionNote(id, formData);
  }

  async function close(formData: FormData) {
    "use server";
    await closeTransaction(id, formData);
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-primary">{transaction.title}</h1>
          <p className="text-muted-foreground">
            {TRANSACTION_STAGE_LABELS[transaction.stage]}
            {transaction.contact_name ? ` · ${transaction.contact_name}` : ""}
            {transaction.property_address ? ` · ${transaction.property_address}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/properties">Back to properties</Link>
          </Button>
          {transaction.contact_id ? (
            <Button asChild variant="outline">
              <Link href={`/contacts/${transaction.contact_id}`}>Open contact</Link>
            </Button>
          ) : null}
          {transaction.property_id ? (
            <Button asChild variant="outline">
              <Link href={`/properties/${transaction.property_id}`}>Open listing</Link>
            </Button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {TRANSACTION_STAGES.map((stage) => (
          <form key={stage} action={changeStage}>
            <input type="hidden" name="stage" value={stage} />
            {stage === "closed" ? (
              <input
                type="hidden"
                name="home_anniversary"
                value={transaction.home_anniversary || transaction.closing_date || today}
              />
            ) : null}
            <Button
              type="submit"
              size="sm"
              variant={transaction.stage === stage ? "default" : "outline"}
            >
              {TRANSACTION_STAGE_LABELS[stage]}
            </Button>
          </form>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Key dates</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={saveDates} className="grid gap-4">
            <Field label="Title" htmlFor="title">
              <Input id="title" name="title" defaultValue={transaction.title} required />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              {TRANSACTION_DATE_FIELDS.map(([field, label]) => {
                const value = transaction[field];
                const missed = Boolean(value && value < today && transaction.stage !== "closed");
                return (
                  <Field key={field} label={missed ? `${label} · missed` : label} htmlFor={field}>
                    <Input
                      id={field}
                      name={field}
                      type="date"
                      defaultValue={value ?? ""}
                      className={missed ? "border-foreground" : undefined}
                    />
                  </Field>
                );
              })}
            </div>
            <div>
              <Button type="submit">Save dates</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {TRANSACTION_STAGES.map((stage) => {
        const items = checklist.filter((item) => item.stage === stage);
        if (items.length === 0) return null;
        return (
          <Card key={stage}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>{TRANSACTION_STAGE_LABELS[stage]} checklist</CardTitle>
                <Badge className={TRANSACTION_STAGE_STYLES[stage]}>
                  {items.filter((item) => item.completed_at).length}/{items.length} done
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="grid gap-2">
              {items.map((item) => {
                const missed = Boolean(
                  item.due_date && !item.completed_at && item.due_date < today && transaction.stage !== "closed",
                );
                async function toggle(formData: FormData) {
                  "use server";
                  await toggleChecklistItem(item.id, formData);
                }
                return (
                  <form
                    key={item.id}
                    action={toggle}
                    className="flex flex-col gap-2 rounded-md border border-border px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className={`font-semibold ${item.completed_at ? "text-muted-foreground line-through" : ""}`}>
                        {item.label}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {item.due_date ? `Due ${formatDate(item.due_date)}` : "No due date"}
                        {missed ? " · missed" : ""}
                        {item.completed_at ? " · done" : ""}
                      </p>
                    </div>
                    <input type="hidden" name="completed" value={item.completed_at ? "0" : "1"} />
                    <Button type="submit" size="sm" variant={item.completed_at ? "outline" : "default"}>
                      {item.completed_at ? "Mark open" : "Mark done"}
                    </Button>
                  </form>
                );
              })}
            </CardContent>
          </Card>
        );
      })}

      <Card>
        <CardHeader>
          <CardTitle>Notes</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <form action={addNote} className="grid gap-3">
            <Field label="Add a note" htmlFor="body">
              <Textarea id="body" name="body" required placeholder="What changed on this deal?" />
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

      {transaction.stage === "closed" ? (
        <Card>
          <CardHeader>
            <CardTitle>Closed</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            <p>Home anniversary {formatDate(transaction.home_anniversary)}</p>
            {transaction.contact_id ? (
              <p>
                Contact marked Past Clients, typed Past Client, and tagged Past Client
                {transaction.contact_fields_applied_at
                  ? ", and the home anniversary was written on the contact."
                  : ". Contact type and home anniversary will apply when those fields exist."}
              </p>
            ) : (
              <p>No contact was linked, so no Past Client update was needed.</p>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Close transaction</CardTitle>
            <p className="text-sm text-muted-foreground">
              Marks the deal Closed, sets the contact to Past Client, tags Past Client, and writes
              the home anniversary on the contact.
            </p>
          </CardHeader>
          <CardContent>
            <form action={close} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <Field label="Home anniversary" htmlFor="home_anniversary">
                <Input
                  id="home_anniversary"
                  name="home_anniversary"
                  type="date"
                  defaultValue={transaction.closing_date || today}
                  required
                />
              </Field>
              <Button type="submit">Mark Closed</Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
