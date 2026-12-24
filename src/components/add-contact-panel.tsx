"use client";

import { useEffect, useId, useState } from "react";
import { createContact } from "@/lib/actions";
import type { Group } from "@/lib/types";
import { ContactForm } from "@/components/contact-form";
import { Button } from "@/components/ui/button";

export function AddContactPanel({
  groups,
  crmFieldsReady = true,
}: {
  groups: Group[];
  crmFieldsReady?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        Add contact
      </Button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-foreground/40 p-4 md:p-8">
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Close add contact"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="relative z-10 mt-8 w-full max-w-2xl rounded-xl border border-border bg-card p-5 shadow-sm"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 id={titleId} className="font-serif text-2xl text-primary">
                  Add contact
                </h2>
                <p className="text-sm text-muted-foreground">
                  Enter the contact details, then save.
                </p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => setOpen(false)}>
                Close
              </Button>
            </div>
            <ContactForm
              action={createContact}
              groups={groups}
              submitLabel="Save contact"
              idPrefix="add-contact"
              crmFieldsReady={crmFieldsReady}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
