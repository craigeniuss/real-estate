const GOOGLE_DISABLED_MESSAGE =
  "Google sign-in is not turned on for this site yet. Sign in with email and password, or try again after Google is enabled.";

export function friendlyGoogleSignInError(message: string | null | undefined) {
  if (!message) return "Could not start Google sign-in.";
  const lower = message.toLowerCase();
  if (
    lower.includes("provider is not enabled") ||
    lower.includes("unsupported provider")
  ) {
    return GOOGLE_DISABLED_MESSAGE;
  }
  if (
    lower.includes("access_denied") ||
    lower.includes("user cancelled") ||
    lower.includes("user canceled")
  ) {
    return "Google sign-in was cancelled. Try again, or use email and password.";
  }
  return message;
}

export function oauthStartUrl(providerUrl: string) {
  const url = new URL(providerUrl);
  url.searchParams.delete("skip_http_redirect");
  return url.toString();
}

function readAuthorizeError(payload: unknown, fallback: string) {
  if (!payload || typeof payload !== "object") return fallback;
  const record = payload as {
    msg?: unknown;
    error_description?: unknown;
    error?: unknown;
    message?: unknown;
  };
  for (const value of [
    record.msg,
    record.error_description,
    record.error,
    record.message,
  ]) {
    if (typeof value === "string" && value.trim()) return value;
  }
  return fallback;
}

export async function readGoogleOAuthStartError(providerUrl: string) {
  try {
    const response = await fetch(providerUrl, {
      method: "GET",
      redirect: "manual",
    });
    if (
      response.type === "opaqueredirect" ||
      (response.status >= 300 && response.status < 400)
    ) {
      return null;
    }
    if (response.ok) return null;

    const text = await response.text();
    try {
      return friendlyGoogleSignInError(
        readAuthorizeError(
          JSON.parse(text),
          text || "Could not start Google sign-in.",
        ),
      );
    } catch {
      return friendlyGoogleSignInError(text || "Could not start Google sign-in.");
    }
  } catch {
    // If the status check cannot run, still send the browser to the OAuth URL.
    return null;
  }
}
