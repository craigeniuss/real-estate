"use client";

import { useActionState } from "react";
import { submitRecruitingInterest } from "@/lib/public-recruiting";
import { RECRUITING_LICENSE_OPTIONS } from "@/lib/recruiting";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/field";

export function PublicRecruitingForm() {
  const [state, action, pending] = useActionState(submitRecruitingInterest, null);

  return (
    <form action={action} className="grid gap-4" id="recruiting-form">
      <div className="hidden" aria-hidden="true">
        <label htmlFor="recruiting-company">Company</label>
        <input id="recruiting-company" name="company" tabIndex={-1} autoComplete="off" />
      </div>
      <Field label="Full name" htmlFor="recruiting-name">
        <Input
          id="recruiting-name"
          name="name"
          required
          autoComplete="name"
          className="h-12 text-base"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone number" htmlFor="recruiting-phone">
          <Input
            id="recruiting-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            className="h-12 text-base"
          />
        </Field>
        <Field label="Email address" htmlFor="recruiting-email">
          <Input
            id="recruiting-email"
            name="email"
            type="email"
            autoComplete="email"
            className="h-12 text-base"
          />
        </Field>
      </div>
      <p className="text-xs leading-5 text-neutral-500">Share a phone number or an email so we can reply.</p>
      <Field label="Where are you in your career?" htmlFor="recruiting-license">
        <Select id="recruiting-license" name="license_status" className="h-12 text-base" defaultValue="">
          <option value="">Select one</option>
          {RECRUITING_LICENSE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Years in real estate or related work" htmlFor="recruiting-experience">
        <Input
          id="recruiting-experience"
          name="experience"
          className="h-12 text-base"
          placeholder="Example: 3 years, or career change"
        />
      </Field>
      <Field label="What should we know?" htmlFor="recruiting-message">
        <Textarea
          id="recruiting-message"
          name="message"
          className="min-h-28 text-base"
          placeholder="Current brokerage, production, or what you want next"
        />
      </Field>
      <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Sending…" : "Start the conversation"}
      </Button>
      {state ? (
        <p
          className={`rounded-md border px-3 py-2 text-sm ${
            state.ok ? "border-primary bg-muted text-foreground" : "border-foreground bg-muted text-foreground"
          }`}
          role="status"
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
