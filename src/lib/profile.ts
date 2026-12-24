import type { SupabaseClient, User } from "@supabase/supabase-js";

export async function upsertProfileForUser(
  supabase: SupabaseClient,
  user: User,
) {
  const { data: existing } = await supabase
    .from("profiles")
    .select("id, email")
    .eq("id", user.id)
    .maybeSingle();

  if (existing) {
    if (!existing.email && user.email) {
      const { error } = await supabase
        .from("profiles")
        .update({
          email: user.email,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);
      if (error) return { ok: false as const, error: error.message };
    }
  } else {
    const { error } = await supabase.from("profiles").insert({
      id: user.id,
      email: user.email ?? null,
    });
    if (error) return { ok: false as const, error: error.message };
  }

  return { ok: true as const };
}
