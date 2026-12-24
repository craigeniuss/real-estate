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
    <form action={action} className="grid gap-4" id="lead-form">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="intent" value={intent} />
      <Field label="Full name" htmlFor="lead-name">
        <Input
          id="lead-name"
          name="name"
          required
          autoComplete="name"
          className="h-12 text-base"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone number" htmlFor="lead-phone">
          <Input
            id="lead-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            className="h-12 text-base"
          />
        </Field>
        <Field label="Email address" htmlFor="lead-email">
          <Input
            id="lead-email"
            name="email"
            type="email"
            autoComplete="email"
            className="h-12 text-base"
          />
        </Field>
      </div>
      <p className="text-xs leading-5 text-neutral-500">Share a phone number or an email so we can reply.</p>
      <Field label={intent === "showing" ? "Showing details" : "Your question"} htmlFor="lead-message">
        <Textarea
          id="lead-message"
          name="message"
          className="min-h-28 text-base"
          placeholder={
            intent === "showing"
              ? "Preferred day or time for a showing"
              : "What would you like to know?"
          }
        />
      </Field>
      <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Sending…" : intent === "showing" ? "Schedule a Showing" : "Request More Info"}
      </Button>
      {state ? (
        <p
          className={`rounded-md border px-3 py-2 text-sm ${
            state.ok
              ? "border-primary bg-muted text-foreground"
              : "border-foreground bg-muted text-foreground"
          }`}
          role="status"
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
