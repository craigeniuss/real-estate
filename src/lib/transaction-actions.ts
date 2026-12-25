"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { applyClosedContactFields } from "@/lib/transaction-close";
import {
  DEFAULT_CHECKLIST,
  PAST_CLIENT_TYPE,
  TRANSACTION_DATE_FIELDS,
  TRANSACTION_STAGES,
  checklistDueDate,
  isTransactionStage,
  type TransactionDateField,
} from "@/lib/transactions";

function emptyToNull(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  return text ? text : null;
}

function readDates(formData: FormData) {
  const dates = {} as Record<TransactionDateField, string | null>;
  for (const [field] of TRANSACTION_DATE_FIELDS) {
    dates[field] = emptyToNull(formData.get(field));
  }
  return dates;
}

function revalidateTransactions(transactionId?: string, contactId?: string | null, propertyId?: string | null) {
  revalidatePath("/transactions");
  revalidatePath("/properties");
  revalidatePath("/dashboard");
  revalidatePath("/contacts");
  if (transactionId) revalidatePath(`/transactions/${transactionId}`);
  if (contactId) revalidatePath(`/contacts/${contactId}`);
  if (propertyId) revalidatePath(`/properties/${propertyId}`);
}

async function ownedTransaction(
  supabase: Awaited<ReturnType<typeof createClient>>,
  transactionId: string,
  userId: string,
) {
  const { data, error } = await supabase
    .from("transactions")
    .select("id, contact_id, property_id, stage, closing_date, title")
    .eq("id", transactionId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Transaction not found.");
  return data as {
    id: string;
    contact_id: string | null;
    property_id: string | null;
    stage: string;
    closing_date: string | null;
    title: string;
  };
}

async function seedChecklist(
  supabase: Awaited<ReturnType<typeof createClient>>,
  transactionId: string,
  userId: string,
  dates: Record<TransactionDateField, string | null>,
) {
  const rows = TRANSACTION_STAGES.flatMap((stage) =>
    DEFAULT_CHECKLIST[stage].map((label, index) => ({
      transaction_id: transactionId,
      user_id: userId,
      stage,
      label,
      due_date: checklistDueDate(stage, dates),
      position: index,
    })),
  );
  const { error } = await supabase.from("transaction_checklist_items").insert(rows);
  if (error) throw new Error(error.message);
}

export async function createTransaction(formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const contactId = emptyToNull(formData.get("contact_id"));
  const propertyId = emptyToNull(formData.get("property_id"));
  if (!contactId && !propertyId) {
    throw new Error("Choose a contact or a listing.");
  }

  let contactName: string | null = null;
  if (contactId) {
    const { data: contact } = await supabase
      .from("contacts")
      .select("id, name")
      .eq("id", contactId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!contact) throw new Error("Contact not found.");
    contactName = contact.name as string;
  }

  let propertyAddress: string | null = null;
  if (propertyId) {
    const { data: property } = await supabase
      .from("properties")
      .select("id, address")
      .eq("id", propertyId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!property) throw new Error("Listing not found.");
    propertyAddress = property.address as string;
  }

  const title =
    emptyToNull(formData.get("title")) ||
    propertyAddress ||
    contactName ||
    "Transaction";
  const dates = readDates(formData);
  const notes = emptyToNull(formData.get("notes"));

  const { data, error } = await supabase
    .from("transactions")
    .insert({
      user_id: user.id,
      contact_id: contactId,
      property_id: propertyId,
      title,
      stage: "under_contract",
      notes,
      ...dates,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  await seedChecklist(supabase, data.id as string, user.id, dates);
  if (notes) {
    const { error: noteError } = await supabase.from("transaction_notes").insert({
      transaction_id: data.id,
      user_id: user.id,
      body: notes,
    });
    if (noteError) throw new Error(noteError.message);
  }

  revalidateTransactions(data.id as string, contactId, propertyId);
  redirect(`/transactions/${data.id}`);
}

export async function updateTransactionStage(transactionId: string, formData: FormData) {
  const user = await requireUser();
  const stage = String(formData.get("stage") ?? "");
  if (!isTransactionStage(stage)) throw new Error("Invalid transaction stage.");
  const supabase = await createClient();
  const transaction = await ownedTransaction(supabase, transactionId, user.id);

  if (stage === "closed") {
    await closeTransaction(transactionId, formData);
    return;
  }

  const { error } = await supabase
    .from("transactions")
    .update({
      stage,
      closed_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", transactionId)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidateTransactions(transactionId, transaction.contact_id, transaction.property_id);
}

export async function updateTransactionDates(transactionId: string, formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const transaction = await ownedTransaction(supabase, transactionId, user.id);
  const dates = readDates(formData);
  const title = emptyToNull(formData.get("title"));
  const { error } = await supabase
    .from("transactions")
    .update({
      ...dates,
      ...(title ? { title } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("id", transactionId)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);

  for (const stage of TRANSACTION_STAGES) {
    const due = checklistDueDate(stage, dates);
    await supabase
      .from("transaction_checklist_items")
      .update({ due_date: due })
      .eq("transaction_id", transactionId)
      .eq("user_id", user.id)
      .eq("stage", stage)
      .is("completed_at", null);
  }

  revalidateTransactions(transactionId, transaction.contact_id, transaction.property_id);
}

export async function toggleChecklistItem(itemId: string, formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const completed = String(formData.get("completed") ?? "") === "1";
  const { data: item, error: itemError } = await supabase
    .from("transaction_checklist_items")
    .select("id, transaction_id")
    .eq("id", itemId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (itemError) throw new Error(itemError.message);
  if (!item) throw new Error("Checklist item not found.");

  const { error } = await supabase
    .from("transaction_checklist_items")
    .update({ completed_at: completed ? new Date().toISOString() : null })
    .eq("id", itemId)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);

  const transaction = await ownedTransaction(supabase, item.transaction_id as string, user.id);
  await supabase
    .from("transactions")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", transaction.id)
    .eq("user_id", user.id);
  revalidateTransactions(transaction.id, transaction.contact_id, transaction.property_id);
}

export async function addTransactionNote(transactionId: string, formData: FormData) {
  const user = await requireUser();
  const body = String(formData.get("body") ?? "").trim();
  if (!body) throw new Error("Note is required.");
  const supabase = await createClient();
  const transaction = await ownedTransaction(supabase, transactionId, user.id);
  const { error } = await supabase.from("transaction_notes").insert({
    transaction_id: transactionId,
    user_id: user.id,
    body,
  });
  if (error) throw new Error(error.message);
  await supabase
    .from("transactions")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", transactionId)
    .eq("user_id", user.id);
  revalidateTransactions(transactionId, transaction.contact_id, transaction.property_id);
}

export async function closeTransaction(transactionId: string, formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const transaction = await ownedTransaction(supabase, transactionId, user.id);
  const anniversary =
    emptyToNull(formData.get("home_anniversary")) ||
    emptyToNull(formData.get("closing_date")) ||
    transaction.closing_date ||
    new Date().toISOString().slice(0, 10);
  const now = new Date().toISOString();

  let appliedAt: string | null = null;
  if (transaction.contact_id) {
    const result = await applyClosedContactFields(supabase, {
      contactId: transaction.contact_id,
      userId: user.id,
      contactType: PAST_CLIENT_TYPE,
      anniversary,
      closingDate: transaction.closing_date || anniversary,
    });
    if (result.applied) appliedAt = now;
  } else {
    appliedAt = now;
  }

  const { error } = await supabase
    .from("transactions")
    .update({
      stage: "closed",
      closed_at: now,
      home_anniversary: anniversary,
      pending_contact_type: transaction.contact_id ? PAST_CLIENT_TYPE : null,
      pending_home_anniversary: transaction.contact_id ? anniversary : null,
      contact_fields_applied_at: appliedAt,
      closing_date: transaction.closing_date || anniversary,
      updated_at: now,
    })
    .eq("id", transactionId)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);

  revalidateTransactions(transactionId, transaction.contact_id, transaction.property_id);
}
