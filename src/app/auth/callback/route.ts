import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { upsertProfileForUser } from "@/lib/profile";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/env";

const EMAIL_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function siteOrigin(request: NextRequest) {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedHost) {
    return `${forwardedProto || "https"}://${forwardedHost}`;
  }
  return request.nextUrl.origin;
}

const RESET_PASSWORD_PATH = "/auth/reset-password";

function loginRedirect(origin: string, message: string) {
  const url = new URL("/login", origin);
  url.searchParams.set("error", message);
  return NextResponse.redirect(url);
}

function safeInternalPath(value: string | null) {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return null;
  }
  return value;
}

function destinationPath(
  request: NextRequest,
  otpType: EmailOtpType | null,
) {
  const next = safeInternalPath(request.nextUrl.searchParams.get("next"));
  if (otpType === "recovery" || next === RESET_PASSWORD_PATH) {
    return RESET_PASSWORD_PATH;
  }
  return "/dashboard";
}

export async function GET(request: NextRequest) {
  const origin = siteOrigin(request);
  const authError =
    request.nextUrl.searchParams.get("error_description") ||
    request.nextUrl.searchParams.get("error");

  if (authError) {
    return loginRedirect(origin, authError);
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/login", origin));
  }

  const code = request.nextUrl.searchParams.get("code");
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const typeParam = request.nextUrl.searchParams.get("type");
  const otpType =
    typeParam && EMAIL_OTP_TYPES.has(typeParam as EmailOtpType)
      ? (typeParam as EmailOtpType)
      : null;

  const destination = destinationPath(request, otpType);
  const successRedirect = NextResponse.redirect(new URL(destination, origin));
  const { url, anonKey } = getSupabaseEnv();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          successRedirect.cookies.set(name, value, options);
        });
      },
    },
  });

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return loginRedirect(origin, error.message);
  } else if (tokenHash && otpType) {
    const { error } = await supabase.auth.verifyOtp({
      type: otpType,
      token_hash: tokenHash,
    });
    if (error) return loginRedirect(origin, error.message);
  } else {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return loginRedirect(origin, "Sign-in did not complete. Try signing in again.");
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return loginRedirect(origin, "Sign-in did not complete. Try signing in again.");
  }

  const profile = await upsertProfileForUser(supabase, user);
  if (!profile.ok) {
    return loginRedirect(origin, profile.error);
  }

  return successRedirect;
}
