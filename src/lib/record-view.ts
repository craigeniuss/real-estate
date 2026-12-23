"use server";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function recordPublicView(slug: string) {
  if (!isSupabaseConfigured() || !slug) return;
  const supabase = await createClient();
  await supabase.rpc("record_public_view", { p_slug: slug });
}
