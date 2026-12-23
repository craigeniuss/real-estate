"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function ensureProfileAfterLogin() {
  if (!isSupabaseConfigured()) {
    return { ok: false as const, error: "Supabase is not configured." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false as const, error: "Sign-in did not complete." };
  }

  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("profiles")
      .update({
        phone: user.phone ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);
    if (error) return { ok: false as const, error: error.message };
  } else {
    const { error } = await supabase.from("profiles").insert({
      id: user.id,
      phone: user.phone ?? null,
      email: user.email ?? null,
    });
    if (error) return { ok: false as const, error: error.message };
  }

  return { ok: true as const };
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
