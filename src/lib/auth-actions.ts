"use server";

import { redirect } from "next/navigation";
import { displayPhone, normalizePhone } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

function profilePhone(phone: string | null | undefined) {
  if (!phone) return null;
  const normalized = normalizePhone(phone.startsWith("+") ? phone : `+${phone.replace(/\D/g, "")}`);
  return normalized ? displayPhone(normalized) : phone;
}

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
    .select("id, phone")
    .eq("id", user.id)
    .maybeSingle();

  if (existing) {
    if (!existing.phone && user.phone) {
      const { error } = await supabase
        .from("profiles")
        .update({
          phone: profilePhone(user.phone),
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);
      if (error) return { ok: false as const, error: error.message };
    }
  } else {
    const { error } = await supabase.from("profiles").insert({
      id: user.id,
      phone: profilePhone(user.phone),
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
