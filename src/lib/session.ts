import { cookies } from "next/headers";
import { DEMO_COOKIE } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function isDemoSession() {
  if (isSupabaseConfigured()) return false;
  const store = await cookies();
  return store.get(DEMO_COOKIE)?.value === "1";
}

export async function getSessionUser() {
  if (!isSupabaseConfigured()) {
    const demo = await isDemoSession();
    return demo ? { id: "demo-user", phone: "+13035550148" } : null;
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { id: user.id, phone: user.phone ?? null };
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("You must be signed in.");
  }
  return user;
}
