"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ensureProfileAfterLogin } from "@/lib/auth-actions";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";

const SETUP_MESSAGE =
  "Supabase is not configured, so no email was sent and this code cannot be verified. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then enable Email auth.";

export function VerifyForm({
  email,
  configured,
}: {
  email: string;
  configured: boolean;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(configured ? null : SETUP_MESSAGE);
  const [pending, setPending] = useState(false);

  async function verify(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!configured) {
      setError(SETUP_MESSAGE);
      return;
    }

    const token = code.replace(/\D/g, "");
    if (token.length !== 6) {
      setError("Enter the 6-digit code from the email.");
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token,
        type: "email",
      });
      if (verifyError) throw verifyError;

      const result = await ensureProfileAfterLogin();
      if (!result.ok) throw new Error(result.error);

      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That code did not work.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={verify} className="grid gap-4">
      <p className="text-sm text-muted-foreground">
        Enter the 6-digit code sent to {email}.
      </p>
      <Field label="One-time code" htmlFor="code">
        <Input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="123456"
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
          required
        />
      </Field>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Verifying…" : "Verify and continue"}
      </Button>
      <Button asChild variant="ghost">
        <Link href="/login">Use a different email</Link>
      </Button>
      {error ? (
        <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-950">
          {error}
        </p>
      ) : null}
    </form>
  );
}
