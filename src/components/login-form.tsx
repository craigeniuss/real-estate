"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  requestPasswordReset,
  signInWithEmailPassword,
  signUpWithEmailPassword,
} from "@/lib/auth-actions";
import { isValidEmail, normalizeEmail } from "@/lib/email";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";

const MIN_PASSWORD_LENGTH = 6;
const INCORRECT_CREDENTIALS = "Email or password is incorrect.";

type Mode = "signin" | "signup" | "forgot" | "forgot-sent";

function isIncorrectCredentials(message: string | null) {
  if (!message) return false;
  return (
    message === INCORRECT_CREDENTIALS ||
    message.toLowerCase().includes("invalid login credentials")
  );
}

export function LoginForm({
  configured,
  initialError,
  initialNotice,
}: {
  configured: boolean;
  initialError?: string | null;
  initialNotice?: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [notice, setNotice] = useState<string | null>(initialNotice ?? null);
  const [pending, setPending] = useState(false);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setNotice(null);
    setPassword("");
    setConfirmPassword("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }

    if (mode === "forgot") {
      if (!configured) {
        setError(
          "Supabase is not configured, so a reset email cannot be sent. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then enable Email auth.",
        );
        return;
      }

      setPending(true);
      try {
        const result = await requestPasswordReset({
          email: normalizeEmail(email),
        });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setResetSentTo(normalizeEmail(email));
        setMode("forgot-sent");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not send the reset email.",
        );
      } finally {
        setPending(false);
      }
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

  if (mode === "forgot-sent" && resetSentTo) {
    return (
      <div className="grid gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Check your email</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            If an account exists for {resetSentTo}, we sent a password reset
            link. Open that email, choose a new password, then sign in.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setResetSentTo(null);
            switchMode("signin");
          }}
        >
          Back to sign in
        </Button>
      </div>
    );
  }

  const showForgotButton = mode === "signin" && isIncorrectCredentials(error);

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">
          {mode === "signup"
            ? "Create account"
            : mode === "forgot"
              ? "Forgot my password"
              : "Sign in"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {mode === "signup"
            ? "Choose an email and password. You will use them to sign in later."
            : mode === "forgot"
              ? "Enter the email for your account. We will send a reset link if that account exists."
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
        {mode === "forgot" ? null : (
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
        )}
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
              : mode === "forgot"
                ? "Sending…"
                : "Signing in…"
            : mode === "signup"
              ? "Create account"
              : mode === "forgot"
                ? "Send reset email"
                : "Sign in"}
        </Button>
        {notice ? (
          <p className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-950">
            {notice}
          </p>
        ) : null}
        {error ? (
          <p className="rounded-md border border-foreground bg-muted px-3 py-2 text-sm text-foreground">
            {error}
          </p>
        ) : null}
        {showForgotButton ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => switchMode("forgot")}
          >
            Forgot my password
          </Button>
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
          {mode === "signup" ? "Already have an account? " : "Remembered it? "}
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
