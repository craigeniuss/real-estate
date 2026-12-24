import { createHash, randomBytes } from "node:crypto";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseEnv, isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import type { Contact } from "@/lib/types";

export const GROKBOT_KEY_COOKIE = "investable_grokbot_key";
export const GROKBOT_KEY_PREFIX = "inv_gb_";

export type GrokbotConnection = {
  user_id: string;
  key_prefix: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
};

export function hashGrokbotKey(apiKey: string) {
  return createHash("sha256").update(apiKey.trim()).digest("hex");
}

export function createGrokbotApiKey() {
  return `${GROKBOT_KEY_PREFIX}${randomBytes(24).toString("hex")}`;
}

export function readBearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || request.headers.get("x-api-key")?.trim() || "";
}

function anonClient() {
  const { url, anonKey } = getSupabaseEnv();
  return createSupabaseClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getGrokbotConnection(): Promise<GrokbotConnection | null> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("grokbot_connections")
    .select("user_id, key_prefix, created_at, last_used_at, revoked_at")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data || data.revoked_at) return null;
  return data as GrokbotConnection;
}

export async function connectGrokbotAccount() {
  const user = await requireUser();
  const supabase = await createClient();
  const apiKey = createGrokbotApiKey();
  const { error } = await supabase.from("grokbot_connections").upsert({
    user_id: user.id,
    key_prefix: apiKey.slice(0, 14),
    key_hash: hashGrokbotKey(apiKey),
    created_at: new Date().toISOString(),
    last_used_at: null,
    revoked_at: null,
  });
  if (error) throw new Error(error.message);
  const cookieStore = await cookies();
  cookieStore.set(GROKBOT_KEY_COOKIE, apiKey, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/settings",
    maxAge: 60 * 10,
  });
  return apiKey;
}

export async function disconnectGrokbotAccount() {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("grokbot_connections")
    .update({ revoked_at: new Date().toISOString() })
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  const cookieStore = await cookies();
  cookieStore.delete(GROKBOT_KEY_COOKIE);
}

export async function readShownGrokbotKey() {
  const cookieStore = await cookies();
  return cookieStore.get(GROKBOT_KEY_COOKIE)?.value ?? null;
}

export async function morningDigestForGrokbotKey(apiKey: string): Promise<string | null> {
  if (!isSupabaseConfigured() || !apiKey) return null;
  const supabase = anonClient();
  const { data: owner, error: ownerError } = await supabase.rpc("grokbot_connection_for_key", {
    p_api_key: apiKey,
  });
  if (ownerError) throw new Error(ownerError.message);
  if (!owner) return null;
  const { data, error } = await supabase.rpc("grokbot_morning_digest_for_key", {
    p_api_key: apiKey,
  });
  if (error) {
    if (/does not exist|schema cache|could not find the function/i.test(error.message)) return null;
    throw new Error(error.message);
  }
  return (data as string | null) ?? null;
}

export async function contactsForGrokbotKey(apiKey: string): Promise<Contact[] | null> {
  if (!isSupabaseConfigured() || !apiKey) return null;
  const supabase = anonClient();
  const { data: owner, error: ownerError } = await supabase.rpc("grokbot_connection_for_key", {
    p_api_key: apiKey,
  });
  if (ownerError) throw new Error(ownerError.message);
  if (!owner) return null;
  const { data, error } = await supabase.rpc("grokbot_contacts_for_key", {
    p_api_key: apiKey,
  });
  if (error) throw new Error(error.message);
  return (data ?? []) as Contact[];
}

export function grokbotGenerationConfig() {
  const xaiKey = process.env.XAI_API_KEY?.trim() ?? "";
  if (xaiKey) {
    return {
      provider: "xai" as const,
      apiKey: xaiKey,
      baseUrl: (process.env.XAI_BASE_URL?.trim() || "https://api.x.ai/v1").replace(/\/$/, ""),
      model: process.env.XAI_MODEL?.trim() || "grok-4.5",
    };
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim() ?? "";
  if (openRouterKey) {
    return {
      provider: "openrouter" as const,
      apiKey: openRouterKey,
      baseUrl: (process.env.OPENROUTER_BASE_URL?.trim() || "https://openrouter.ai/api/v1").replace(
        /\/$/,
        "",
      ),
      model: process.env.OPENROUTER_MODEL?.trim() || "x-ai/grok-4.5",
    };
  }

  return null;
}
