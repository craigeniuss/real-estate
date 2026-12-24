"use client";

import { useActionState } from "react";
import { submitWebsiteLead } from "@/lib/public-lead";
import type { WebsiteLeadIntent } from "@/lib/listing-contact";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/field";

const COPY: Record<
  WebsiteLeadIntent,
  {
    detailLabel: string;
    detailPlaceholder: string;
    detailRequired?: boolean;
    messageLabel: string;
    messagePlaceholder: string;
    submit: string;
    emailRequired?: boolean;
  }
> = {
  listing_alerts: {
    detailLabel: "Areas or home details",
    detailPlaceholder: "Neighborhoods, beds, budget, or accessibility needs",
    messageLabel: "Anything else?",
    messagePlaceholder: "Timing, must-haves, or questions",
    submit: "Get listing alerts",
    emailRequired: true,
  },
  home_value: {
    detailLabel: "Property address",
    detailPlaceholder: "Street, city, and ZIP",
    detailRequired: true,
    messageLabel: "Notes about the home",
    messagePlaceholder: "Updates, condition, or selling timeline",
    submit: "What's my home worth?",
  },
};

export function PublicWebsiteLeadForm({ intent }: { intent: WebsiteLeadIntent }) {
  const [state, action, pending] = useActionState(submitWebsiteLead, null);
  const copy = COPY[intent];
  const prefix = `site-${intent}`;

  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="intent" value={intent} />
      <Field label="Full name" htmlFor={`${prefix}-name`}>
        <Input
          id={`${prefix}-name`}
          name="name"
          required
          autoComplete="name"
          className="h-12 text-base"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone number" htmlFor={`${prefix}-phone`}>
          <Input
            id={`${prefix}-phone`}
            name="phone"
            type="tel"
            autoComplete="tel"
            className="h-12 text-base"
          />
        </Field>
        <Field label="Email address" htmlFor={`${prefix}-email`}>
          <Input
            id={`${prefix}-email`}
            name="email"
            type="email"
            required={copy.emailRequired}
            autoComplete="email"
            className="h-12 text-base"
          />
        </Field>
      </div>
      <p className="text-xs leading-5 text-neutral-500">
        {copy.emailRequired
          ? "Email is required for listing alerts. A phone number is optional."
          : "Share a phone number or an email so we can reply."}
      </p>
      <Field label={copy.detailLabel} htmlFor={`${prefix}-detail`}>
        <Input
          id={`${prefix}-detail`}
          name="detail"
          required={copy.detailRequired}
          className="h-12 text-base"
          placeholder={copy.detailPlaceholder}
        />
      </Field>
      <Field label={copy.messageLabel} htmlFor={`${prefix}-message`}>
        <Textarea
          id={`${prefix}-message`}
          name="message"
          className="min-h-24 text-base"
          placeholder={copy.messagePlaceholder}
        />
      </Field>
      <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Sending…" : copy.submit}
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
