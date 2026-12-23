"use client";

import { useActionState } from "react";
import { submitPublicLead } from "@/lib/public-lead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/field";

export function PublicLeadForm({
  slug,
  intent,
}: {
  slug: string;
  intent: "showing" | "info";
}) {
  const [state, action, pending] = useActionState(submitPublicLead, null);

  return (
    <form action={action} className="grid gap-3" id="lead-form">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="intent" value={intent} />
      <Field label="Name" htmlFor="lead-name">
        <Input id="lead-name" name="name" required autoComplete="name" />
      </Field>
      <Field label="Phone" htmlFor="lead-phone">
        <Input id="lead-phone" name="phone" type="tel" autoComplete="tel" />
      </Field>
      <Field label="Email" htmlFor="lead-email">
        <Input id="lead-email" name="email" type="email" autoComplete="email" />
      </Field>
      <Field label="Message" htmlFor="lead-message">
        <Textarea
          id="lead-message"
          name="message"
          placeholder={
            intent === "showing"
              ? "Preferred day or time for a showing"
              : "What would you like to know?"
          }
        />
      </Field>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sending…" : intent === "showing" ? "Schedule a Showing" : "Request More Info"}
      </Button>
      {state ? (
        <p
          className={`rounded-md border px-3 py-2 text-sm ${
            state.ok
              ? "border-emerald-300 bg-emerald-50 text-emerald-950"
              : "border-red-300 bg-red-50 text-red-950"
          }`}
          role="status"
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
