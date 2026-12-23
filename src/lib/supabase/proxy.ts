import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv, isSupabaseConfigured } from "./env";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/contacts",
  "/groups",
  "/properties",
  "/settings",
  "/search",
  "/notifications",
];

function isProtected(pathname: string) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function isLoginRoute(pathname: string) {
  return pathname === "/login" || pathname.startsWith("/login/");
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

  // Server actions POST back to the page that called them. After email OTP
  // verification the session already exists, so redirecting that POST away
  // from /login/verify drops the profile setup and the client sees an
  // unexpected response. Let the action finish; the form then goes to the dashboard.
  const isServerAction =
    request.method === "POST" && request.headers.has("next-action");

  if (isLoginRoute(pathname) && user && !isServerAction) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}
