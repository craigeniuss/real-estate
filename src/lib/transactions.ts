export const TRANSACTION_STAGES = [
  "under_contract",
  "inspection",
  "appraisal",
  "clear_to_close",
  "closed",
] as const;

export type TransactionStage = (typeof TRANSACTION_STAGES)[number];

export const TRANSACTION_STAGE_LABELS: Record<TransactionStage, string> = {
  under_contract: "Under Contract",
  inspection: "Inspection",
  appraisal: "Appraisal",
  clear_to_close: "Clear to Close",
  closed: "Closed",
};

export const TRANSACTION_STAGE_STYLES: Record<TransactionStage, string> = {
  under_contract: "border-primary bg-primary text-primary-foreground",
  inspection: "border-foreground bg-foreground text-background",
  appraisal: "border-primary bg-primary/15 text-foreground",
  clear_to_close: "border-foreground bg-muted text-foreground",
  closed: "border-border bg-card text-muted-foreground",
};

export const TRANSACTION_DATE_FIELDS = [
  ["contract_date", "Contract date"],
  ["earnest_money_due", "Earnest money due"],
  ["inspection_deadline", "Inspection deadline"],
  ["appraisal_deadline", "Appraisal deadline"],
  ["financing_deadline", "Financing deadline"],
  ["closing_date", "Closing date"],
] as const;

export type TransactionDateField = (typeof TRANSACTION_DATE_FIELDS)[number][0];

export const DEFAULT_CHECKLIST: Record<TransactionStage, string[]> = {
  under_contract: [
    "Earnest money received",
    "Executed contract filed",
    "Title company opened",
  ],
  inspection: [
    "Inspection scheduled",
    "Inspection completed",
    "Repair negotiations finished",
  ],
  appraisal: [
    "Appraisal ordered",
    "Appraisal received",
    "Appraisal contingency cleared",
  ],
  clear_to_close: [
    "Clear to close received",
    "Final walkthrough scheduled",
    "Closing disclosure reviewed",
  ],
  closed: [
    "Closing complete",
    "Keys delivered",
    "Past client follow-up started",
  ],
};

export const PAST_CLIENT_TYPE = "Past Client";
export const PAST_CLIENT_STATUS = "Past Clients";

export function isTransactionStage(value: string): value is TransactionStage {
  return (TRANSACTION_STAGES as readonly string[]).includes(value);
}

export function checklistDueDate(
  stage: TransactionStage,
  dates: Partial<Record<TransactionDateField, string | null>>,
) {
  if (stage === "under_contract") return dates.earnest_money_due ?? dates.contract_date ?? null;
  if (stage === "inspection") return dates.inspection_deadline ?? null;
  if (stage === "appraisal") return dates.appraisal_deadline ?? null;
  if (stage === "clear_to_close" || stage === "closed") return dates.closing_date ?? null;
  return null;
}

export function isMissingRelation(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    /does not exist|schema cache|could not find the table/i.test(message)
  );
}

export function isMissingColumn(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    /column .* does not exist|could not find the .* column/i.test(message)
  );
}
