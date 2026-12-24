import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv, isSupabaseConfigured } from "./env";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/contacts",
  "/groups",
  "/properties",
  "/transactions",
  "/email",
  "/automations",
  "/marketing",
  "/settings",
  "/search",
  "/notifications",
  "/recruiting/pipeline",
];

function isProtected(pathname: string) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function isLoginRoute(pathname: string) {
  return pathname === "/login" || pathname.startsWith("/login/");
}

function isServerAction(request: NextRequest) {
  return request.method === "POST" && request.headers.has("next-action");
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (!isSupabaseConfigured()) {
    if (isProtected(pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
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
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isProtected(pathname) && !user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  const code = request.nextUrl.searchParams.get("code");
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const isAuthCallback =
    pathname === "/auth/callback" || pathname.startsWith("/auth/callback/");
  const isResetPassword =
    pathname === "/auth/reset-password" ||
    pathname.startsWith("/auth/reset-password/");
  if ((code || tokenHash) && !isAuthCallback) {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = "/auth/callback";
    if (isResetPassword) {
      callbackUrl.searchParams.set("next", "/auth/reset-password");
    }
    return NextResponse.redirect(callbackUrl);
  }

  if (isLoginRoute(pathname) && user && !isServerAction(request)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}
