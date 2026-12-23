"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatPhoneInput, isValidPhone, normalizePhone } from "@/lib/phone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";

export function LoginForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function sendCode(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!isValidPhone(phone)) {
      setError("Enter a valid cell number. US numbers can omit +1; other countries need a country code.");
      return;
    }

    const normalized = normalizePhone(phone);

    if (!configured) {
      router.push(`/login/verify?phone=${encodeURIComponent(normalized)}`);
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const { error: otpError } = await supabase.auth.signInWithOtp({
        phone: normalized,
      });
      if (otpError) throw otpError;
      router.push(`/login/verify?phone=${encodeURIComponent(normalized)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the code.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={sendCode} className="grid gap-4">
      <Field label="Cell phone number" htmlFor="phone">
        <Input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="(303) 555-0148"
          value={phone}
          onChange={(event) => setPhone(formatPhoneInput(event.target.value))}
          required
        />
      </Field>
      <p className="text-sm text-muted-foreground">
        US numbers are formatted automatically. Include a country code, such as +44, for other countries.
      </p>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sending…" : "Send code"}
      </Button>
      {error ? (
        <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-950">
          {error}
        </p>
      ) : null}
    </form>
  );
}
