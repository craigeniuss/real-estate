import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { applyPendingClosedContactFields } from "@/lib/transaction-close";
import {
  TRANSACTION_DATE_FIELDS,
  TRANSACTION_STAGE_LABELS,
  isMissingRelation,
  isTransactionStage,
  type TransactionStage,
} from "@/lib/transactions";
import type {
  Transaction,
  TransactionChecklistItem,
  TransactionDeadline,
  TransactionListItem,
  TransactionNote,
} from "@/lib/types";
import { todayIso } from "@/lib/utils";

function asStage(value: string): TransactionStage {
  return isTransactionStage(value) ? value : "under_contract";
}

function asTransaction(row: Record<string, unknown>): Transaction {
  return {
    ...(row as unknown as Transaction),
    stage: asStage(String(row.stage ?? "under_contract")),
  };
}

export async function transactionsReady(): Promise<boolean> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.from("transactions").select("id").limit(1);
  if (isMissingRelation(error)) return false;
  if (error) throw new Error(error.message);
  return true;
}

export async function listTransactions(): Promise<{
  ready: boolean;
  items: TransactionListItem[];
}> {
  const user = await requireUser();
  const supabase = await createClient();
  const ready = await transactionsReady();
  if (!ready) return { ready: false, items: [] };

  await applyPendingClosedContactFields(supabase, user.id);

  const [{ data, error }, { data: contacts, error: contactsError }, { data: properties, error: propertiesError }, { data: checklist, error: checklistError }] =
    await Promise.all([
      supabase.from("transactions").select("*").eq("user_id", user.id).order("updated_at", { ascending: false }),
      supabase.from("contacts").select("id, name").eq("user_id", user.id),
      supabase.from("properties").select("id, address").eq("user_id", user.id),
      supabase
        .from("transaction_checklist_items")
        .select("id, transaction_id, label, due_date, completed_at")
        .eq("user_id", user.id),
    ]);
  if (error) throw new Error(error.message);
  if (contactsError) throw new Error(contactsError.message);
  if (propertiesError) throw new Error(propertiesError.message);
  if (checklistError) throw new Error(checklistError.message);

  const contactNames = new Map((contacts ?? []).map((row) => [row.id as string, row.name as string]));
  const addresses = new Map((properties ?? []).map((row) => [row.id as string, row.address as string]));
  const today = todayIso();
  const missedByTransaction = new Map<string, number>();
  const nextByTransaction = new Map<string, string>();

  function consider(transactionId: string, date: string | null, done: boolean) {
    if (!date || done) return;
    const currentNext = nextByTransaction.get(transactionId);
    if (!currentNext || date < currentNext) nextByTransaction.set(transactionId, date);
    if (date < today) {
      missedByTransaction.set(transactionId, (missedByTransaction.get(transactionId) ?? 0) + 1);
    }
  }

  for (const row of data ?? []) {
    const transaction = asTransaction(row as Record<string, unknown>);
    if (transaction.stage === "closed") continue;
    for (const [field] of TRANSACTION_DATE_FIELDS) {
      consider(transaction.id, transaction[field], false);
    }
  }
  for (const item of checklist ?? []) {
    consider(
      item.transaction_id as string,
      (item.due_date as string | null) ?? null,
      Boolean(item.completed_at),
    );
  }

  const items = (data ?? []).map((row) => {
    const transaction = asTransaction(row as Record<string, unknown>);
    return {
      ...transaction,
      contact_name: transaction.contact_id ? contactNames.get(transaction.contact_id) ?? null : null,
      property_address: transaction.property_id ? addresses.get(transaction.property_id) ?? null : null,
      missed_count: transaction.stage === "closed" ? 0 : missedByTransaction.get(transaction.id) ?? 0,
      next_deadline: transaction.stage === "closed" ? null : nextByTransaction.get(transaction.id) ?? null,
    } satisfies TransactionListItem;
  });

  return { ready: true, items };
}

export async function listTransactionDeadlines(): Promise<TransactionDeadline[]> {
  const { ready, items } = await listTransactions();
  if (!ready) return [];
  const user = await requireUser();
  const supabase = await createClient();
  const today = todayIso();
  const deadlines: TransactionDeadline[] = [];

  for (const transaction of items) {
    if (transaction.stage === "closed") continue;
    for (const [field, label] of TRANSACTION_DATE_FIELDS) {
      const date = transaction[field];
      if (!date) continue;
      deadlines.push({
        id: `${transaction.id}-${field}`,
        transaction_id: transaction.id,
        href: `/transactions/${transaction.id}`,
        title: transaction.title,
        label,
        date,
        overdue: date < today,
      });
    }
  }

  const { data: checklist, error } = await supabase
    .from("transaction_checklist_items")
    .select("id, transaction_id, label, due_date, completed_at, stage")
    .eq("user_id", user.id)
    .is("completed_at", null);
  if (error) throw new Error(error.message);
  const titles = new Map(items.map((item) => [item.id, item]));
  for (const item of checklist ?? []) {
    const date = item.due_date as string | null;
    const transaction = titles.get(item.transaction_id as string);
    if (!date || !transaction || transaction.stage === "closed") continue;
    deadlines.push({
      id: item.id as string,
      transaction_id: transaction.id,
      href: `/transactions/${transaction.id}`,
      title: transaction.title,
      label: `${TRANSACTION_STAGE_LABELS[asStage(String(item.stage))]} · ${item.label as string}`,
      date,
      overdue: date < today,
    });
  }

  return deadlines.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

export async function getTransaction(id: string): Promise<TransactionListItem | null> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (isMissingRelation(error)) return null;
  if (error) throw new Error(error.message);
  if (!data) return null;

  await applyPendingClosedContactFields(supabase, user.id);

  const transaction = asTransaction(data as Record<string, unknown>);
  const [{ data: contact }, { data: property }] = await Promise.all([
    transaction.contact_id
      ? supabase.from("contacts").select("name").eq("id", transaction.contact_id).maybeSingle()
      : Promise.resolve({ data: null }),
    transaction.property_id
      ? supabase.from("properties").select("address").eq("id", transaction.property_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return {
    ...transaction,
    contact_name: (contact?.name as string | undefined) ?? null,
    property_address: (property?.address as string | undefined) ?? null,
    missed_count: 0,
    next_deadline: null,
  };
}

export async function listTransactionChecklist(transactionId: string): Promise<TransactionChecklistItem[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transaction_checklist_items")
    .select("*")
    .eq("transaction_id", transactionId)
    .eq("user_id", user.id)
    .order("position")
    .order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    ...(row as TransactionChecklistItem),
    stage: asStage(String(row.stage)),
  }));
}

export async function listTransactionNotes(transactionId: string): Promise<TransactionNote[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transaction_notes")
    .select("*")
    .eq("transaction_id", transactionId)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as TransactionNote[];
}
