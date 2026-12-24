"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isValidEmail, normalizeEmail } from "@/lib/email";
import { upsertProfileForUser } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const MIN_PASSWORD_LENGTH = 6;

export type AuthActionResult =
  | { ok: true; needsConfirmation?: false }
  | { ok: true; needsConfirmation: true; email: string }
  | { ok: false; error: string };

function readCredentials(input: { email: string; password: string }) {
  const email = normalizeEmail(input.email);
  const password = input.password;
  if (!isValidEmail(email)) {
    return { ok: false as const, error: "Enter a valid email address." };
  }
  if (!password) {
    return { ok: false as const, error: "Enter your password." };
  }
  return { ok: true as const, email, password };
}

function friendlyAuthError(error: { message: string; code?: string }) {
  switch (error.code) {
    case "invalid_credentials":
      return "Email or password is incorrect.";
    case "email_not_confirmed":
      return "Confirm your email, then sign in with the same password.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Sign in instead.";
    case "weak_password":
      return `Use a password with at least ${MIN_PASSWORD_LENGTH} characters.`;
    case "signup_disabled":
      return "New accounts are turned off for this project.";
    case "email_provider_disabled":
      return "Email sign-in is turned off for this project.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many reset emails for now. Wait a few minutes and try again.";
    case "same_password":
      return "Choose a password that is different from the current one.";
    default:
      if (error.message === "Invalid login credentials") {
        return "Email or password is incorrect.";
      }
      return error.message;
  }
}

async function siteOrigin() {
  const headerStore = await headers();
  const forwardedHost = headerStore.get("x-forwarded-host");
  const forwardedProto = headerStore.get("x-forwarded-proto");
  if (forwardedHost) {
    return `${forwardedProto || "https"}://${forwardedHost}`;
  }
  const host = headerStore.get("host");
  if (host) {
    const proto = host.startsWith("localhost") || host.startsWith("127.0.0.1")
      ? "http"
      : "https";
    return `${proto}://${host}`;
  }
  return "http://localhost:3000";
}

export async function signInWithEmailPassword(input: {
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        "Supabase is not configured, so you cannot sign in yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then enable Email auth.",
    };
  }

  const credentials = readCredentials(input);
  if (!credentials.ok) return credentials;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: credentials.email,
    password: credentials.password,
  });
  if (error) {
    return { ok: false, error: friendlyAuthError(error) };
  }
  if (!data.user) {
    return { ok: false, error: "Sign-in did not complete." };
  }

  const profile = await upsertProfileForUser(supabase, data.user);
  if (!profile.ok) return profile;

  return { ok: true };
}

export async function signUpWithEmailPassword(input: {
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        "Supabase is not configured, so you cannot create an account yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then enable Email auth.",
    };
  }

  const credentials = readCredentials(input);
  if (!credentials.ok) return credentials;
  if (credentials.password.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `Use a password with at least ${MIN_PASSWORD_LENGTH} characters.`,
    };
  }

  const supabase = await createClient();
  const origin = await siteOrigin();
  const { data, error } = await supabase.auth.signUp({
    email: credentials.email,
    password: credentials.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });
  if (error) {
    return { ok: false, error: friendlyAuthError(error) };
  }

  if (data.session && data.user) {
    const profile = await upsertProfileForUser(supabase, data.user);
    if (!profile.ok) return profile;
    return { ok: true };
  }

  if (data.user?.identities && data.user.identities.length === 0) {
    return {
      ok: false,
      error: "An account with this email already exists. Sign in instead.",
    };
  }

  return { ok: true, needsConfirmation: true, email: credentials.email };
}

export async function requestPasswordReset(input: {
  email: string;
}): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        "Supabase is not configured, so a reset email cannot be sent. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then enable Email auth.",
    };
  }

  const email = normalizeEmail(input.email);
  if (!isValidEmail(email)) {
    return { ok: false, error: "Enter a valid email address." };
  }

  const supabase = await createClient();
  const origin = await siteOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/reset-password`,
  });
  if (error) {
    return { ok: false, error: friendlyAuthError(error) };
  }

  return { ok: true };
}

export async function updatePasswordAfterReset(input: {
  password: string;
  confirmPassword: string;
}): Promise<AuthActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        "Supabase is not configured, so the password cannot be updated. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then enable Email auth.",
    };
  }

  const password = input.password;
  if (!password) {
    return { ok: false, error: "Enter a new password." };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      error: `Use a password with at least ${MIN_PASSWORD_LENGTH} characters.`,
    };
  }
  if (password !== input.confirmPassword) {
    return { ok: false, error: "Passwords do not match." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      error: "This reset link is invalid or has expired. Request a new one.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return { ok: false, error: friendlyAuthError(error) };
  }

  await supabase.auth.signOut();
  return { ok: true };
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
