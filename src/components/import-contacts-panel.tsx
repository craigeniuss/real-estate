"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { importContactsFromCsv } from "@/lib/actions";
import { parseContactImportCsv, type ContactImportPreview } from "@/lib/contact-import";
import { Button } from "@/components/ui/button";

export function ImportContactsPanel() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [csvText, setCsvText] = useState("");
  const [preview, setPreview] = useState<ContactImportPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const titleId = useId();
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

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
      const next = parseContactImportCsv(text);
      setCsvText(text);
      setPreview(next);
    } catch (caught) {
      setCsvText("");
      setError(caught instanceof Error ? caught.message : "Could not read that CSV.");
    }
  }

  async function importRows() {
    if (!preview || preview.importableCount === 0 || pending) return;
    setPending(true);
    setError(null);
    try {
      const imported = await importContactsFromCsv(csvText);
      setResult(
        `Imported ${imported.imported} contact${imported.imported === 1 ? "" : "s"}${
          imported.skipped ? `. Skipped ${imported.skipped} row${imported.skipped === 1 ? "" : "s"} without a name` : ""
        }.`,
      );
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
        Import contacts
      </Button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-foreground/40 p-4 md:p-8">
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Close import contacts"
            onClick={() => {
              setOpen(false);
              reset();
            }}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="relative z-10 mt-8 w-full max-w-4xl rounded-xl border border-border bg-card p-5 shadow-sm"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 id={titleId} className="font-serif text-2xl text-primary">
                  Import contacts
                </h2>
                <p className="text-sm text-muted-foreground">
                  Upload a CSV with name, phone, email, status, notes, and follow-up date. Rows
                  without a name are skipped.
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

            <div className="grid gap-3">
              <label className="grid gap-1 text-sm">
                <span className="font-semibold">CSV file</span>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,text/csv"
                  aria-label="Choose a contacts CSV file"
                  onChange={(event) => void onFile(event.target.files?.[0])}
                  className="text-sm"
                />
              </label>
              {fileName ? <p className="text-sm text-muted-foreground">{fileName}</p> : null}
              {error ? (
                <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm">{error}</p>
              ) : null}
              {result ? (
                <p className="rounded-md border border-primary bg-muted px-3 py-2 text-sm">{result}</p>
              ) : null}

              {preview ? (
                <div className="grid gap-3">
                  <p className="text-sm text-muted-foreground">
                    Preview: {preview.importableCount} ready to import
                    {preview.skippedCount
                      ? `, ${preview.skippedCount} skipped without a name`
                      : ""}
                    .
                  </p>
                  <div className="max-h-80 overflow-auto rounded-md border border-border">
                    <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
                      <thead className="sticky top-0 bg-muted text-xs uppercase tracking-wide text-muted-foreground">
                        <tr>
                          <th className="px-2 py-2">Row</th>
                          <th className="px-2 py-2">Name</th>
                          <th className="px-2 py-2">Phone</th>
                          <th className="px-2 py-2">Email</th>
                          <th className="px-2 py-2">Status</th>
                          <th className="px-2 py-2">Notes</th>
                          <th className="px-2 py-2">Follow-up</th>
                          <th className="px-2 py-2">Result</th>
                        </tr>
                      </thead>
                      <tbody>
                        {preview.rows.map((row) => (
                          <tr key={row.rowNumber} className={row.skip ? "bg-muted/60" : undefined}>
                            <td className="border-t border-border px-2 py-1.5">{row.rowNumber}</td>
                            <td className="border-t border-border px-2 py-1.5">{row.name || "—"}</td>
                            <td className="border-t border-border px-2 py-1.5">{row.phone || "—"}</td>
                            <td className="border-t border-border px-2 py-1.5">{row.email || "—"}</td>
                            <td className="border-t border-border px-2 py-1.5">{row.status}</td>
                            <td className="max-w-[10rem] truncate border-t border-border px-2 py-1.5">
                              {row.notes || "—"}
                            </td>
                            <td className="border-t border-border px-2 py-1.5">
                              {row.followUpDate || "—"}
                            </td>
                            <td className="border-t border-border px-2 py-1.5">
                              {row.skip ? row.skipReason : row.skipReason ?? "Import"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div>
                    <Button
                      type="button"
                      onClick={() => void importRows()}
                      disabled={pending || preview.importableCount === 0 || Boolean(result)}
                    >
                      {pending ? "Importing…" : `Import ${preview.importableCount} contacts`}
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
