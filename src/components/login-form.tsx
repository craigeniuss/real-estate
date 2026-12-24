"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  signInWithEmailPassword,
  signUpWithEmailPassword,
} from "@/lib/auth-actions";
import { isValidEmail, normalizeEmail } from "@/lib/email";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";

const MIN_PASSWORD_LENGTH = 6;

type Mode = "signin" | "signup";

export function LoginForm({
  configured,
  initialError,
}: {
  configured: boolean;
  initialError?: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [pending, setPending] = useState(false);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setPassword("");
    setConfirmPassword("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }
    if (mode === "signup") {
      if (password.length < MIN_PASSWORD_LENGTH) {
        setError(`Use a password with at least ${MIN_PASSWORD_LENGTH} characters.`);
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    if (!configured) {
      setError(
        "Supabase is not configured, so you cannot sign in yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then enable Email auth.",
      );
      return;
    }

    setPending(true);
    try {
      const payload = { email: normalizeEmail(email), password };
      const result =
        mode === "signup"
          ? await signUpWithEmailPassword(payload)
          : await signInWithEmailPassword(payload);

      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.needsConfirmation) {
        setConfirmEmail(result.email);
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : mode === "signup"
            ? "Could not create the account."
            : "Could not sign in.",
      );
    } finally {
      setPending(false);
    }
  }

  if (confirmEmail) {
    return (
      <div className="grid gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Confirm your email</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Check your email and confirm {confirmEmail}. After that, return here
            and sign in with the same password.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setConfirmEmail(null);
            setMode("signin");
            setPassword("");
            setConfirmPassword("");
            setError(null);
          }}
        >
          Back to sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">
          {mode === "signup" ? "Create account" : "Sign in"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {mode === "signup"
            ? "Choose an email and password. You will use them to sign in later."
            : "Use your email and password. Create an account the first time, then sign in with the same details."}
        </p>
      </div>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </Field>
        <Field label="Password" htmlFor="password">
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </Field>
        {mode === "signup" ? (
          <Field label="Confirm password" htmlFor="confirm-password">
            <Input
              id="confirm-password"
              name="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
          </Field>
        ) : null}
        <Button type="submit" size="lg" disabled={pending}>
          {pending
            ? mode === "signup"
              ? "Creating account…"
              : "Signing in…"
            : mode === "signup"
              ? "Create account"
              : "Sign in"}
        </Button>
        {error ? (
          <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-950">
            {error}
          </p>
        ) : null}
      </form>
      {mode === "signin" ? (
        <p className="text-sm text-muted-foreground">
          First time here?{" "}
          <button
            type="button"
            className="font-semibold text-primary underline-offset-2 hover:underline"
            onClick={() => switchMode("signup")}
          >
            Create an account
          </button>
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Already have an account?{" "}
          <button
            type="button"
            className="font-semibold text-primary underline-offset-2 hover:underline"
            onClick={() => switchMode("signin")}
          >
            Sign in
          </button>
        </p>
      )}
    </div>
  );
}
