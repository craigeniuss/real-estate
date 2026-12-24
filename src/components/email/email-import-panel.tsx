"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { importEmailSubscribersFromCsv } from "@/lib/email-actions";
import { parseEmailImportCsv, type EmailImportPreview } from "@/lib/email-marketing";
import { Button } from "@/components/ui/button";

export function EmailImportPanel({ listId }: { listId?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [csvText, setCsvText] = useState("");
  const [preview, setPreview] = useState<EmailImportPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const titleId = useId();
  const fileRef = useRef<HTMLInputElement>(null);

  function reset() {
    setFileName(null);
    setCsvText("");
    setPreview(null);
    setError(null);
    setPending(false);
    setResult(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function onFile(file: File | undefined) {
    setError(null);
    setResult(null);
    setPreview(null);
    if (!file) return;
    setFileName(file.name);
    try {
      const text = await file.text();
      const next = parseEmailImportCsv(text);
      setCsvText(text);
      setPreview(next);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not read that CSV.");
    }
  }

  async function onImport() {
    if (!csvText) return;
    setPending(true);
    setError(null);
    try {
      const outcome = await importEmailSubscribersFromCsv(csvText, listId);
      setResult(`Imported ${outcome.imported}. Skipped ${outcome.skipped}.`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Import failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        Import CSV
      </Button>
      {open ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/30 p-4 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-xl border border-border bg-white p-5 shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id={titleId} className="font-serif text-2xl text-primary">
                  Import subscribers
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  CSV columns: email, and optionally name, tags, and status.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setOpen(false);
                  reset();
                }}
              >
                Close
              </Button>
            </div>
            <div className="mt-4 grid gap-3">
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => onFile(event.target.files?.[0])}
              />
              {fileName ? <p className="text-sm">{fileName}</p> : null}
              {preview ? (
                <p className="text-sm text-muted-foreground">
                  {preview.importableCount} ready, {preview.skippedCount} skipped.
                </p>
              ) : null}
              {error ? <p className="text-sm text-foreground">{error}</p> : null}
              {result ? <p className="text-sm font-semibold text-primary">{result}</p> : null}
              <Button type="button" disabled={!preview || pending} onClick={onImport}>
                {pending ? "Importing…" : "Import subscribers"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
