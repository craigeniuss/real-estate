"use server";

import { revalidatePath } from "next/cache";
import { isMissingFunction } from "@/lib/recruiting";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isValidEmail, normalizeEmail } from "@/lib/email";
import type { PublicRecruitingResult } from "@/lib/types";

export async function submitRecruitingInterest(
  _previous: PublicRecruitingResult | null,
  formData: FormData,
): Promise<PublicRecruitingResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message: "Interest can be saved after Supabase is configured.",
    };
  }

  const honeypot = String(formData.get("company") ?? "").trim();
  if (honeypot) {
    return { ok: true, message: "Thanks. We will be in touch shortly." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const licenseStatus = String(formData.get("license_status") ?? "").trim();
  const experience = String(formData.get("experience") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!name) return { ok: false, message: "Name is required." };
  if (!phone && !email) {
    return { ok: false, message: "Enter a phone number or an email." };
  }
  if (email && !isValidEmail(email)) {
    return { ok: false, message: "Enter a valid email." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_recruiting_interest", {
    p_name: name,
    p_phone: phone,
    p_email: email,
    p_license_status: licenseStatus,
    p_experience: experience,
    p_message: message,
  });

  if (error) {
    if (
      isMissingFunction(error) ||
      (/recruiting/i.test(error.message) && /does not exist|schema cache/i.test(error.message))
    ) {
      return {
        ok: false,
        message: "Recruiting is being set up. Please try again after the database migration is applied.",
      };
    }
    return { ok: false, message: error.message };
  }

  revalidatePath("/recruiting/pipeline");
  revalidatePath("/contacts");
  revalidatePath("/dashboard");
  revalidatePath("/automations");
  revalidatePath("/notifications");
  return {
    ok: true,
    message: "Thanks. A broker will follow up about next steps.",
  };
}
