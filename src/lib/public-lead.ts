"use server";

import { revalidatePath } from "next/cache";
import { getPublicListing } from "@/lib/data";
import { emailProviderConfigured, sendLeadEmail } from "@/lib/notify-agent";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { PublicLeadResult } from "@/lib/types";

export async function submitPublicLead(
  _previous: PublicLeadResult | null,
  formData: FormData,
): Promise<PublicLeadResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message: "Inquiries can be saved after Supabase is configured.",
    };
  }

  const slug = String(formData.get("slug") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const intent = String(formData.get("intent") ?? "info");

  if (!slug || !name) {
    return { ok: false, message: "Name is required." };
  }
  if (!phone && !email) {
    return { ok: false, message: "Enter a phone number or an email." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_property_lead", {
    p_slug: slug,
    p_name: name,
    p_phone: phone,
    p_email: email,
    p_message: message,
    p_intent: intent === "showing" ? "showing" : "info",
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  const contactId =
    data && typeof data === "object" && "contact_id" in data
      ? String((data as { contact_id?: string }).contact_id ?? "")
      : "";
  if (contactId) {
    const { runWebsiteLeadReply } = await import("@/lib/automations");
    await runWebsiteLeadReply(slug, contactId);
  }

  const listing = await getPublicListing(slug);
  if (listing?.agent.email && emailProviderConfigured()) {
    await sendLeadEmail({
      to: listing.agent.email,
      subject: `${intent === "showing" ? "Showing request" : "Info request"} for ${listing.property.address}`,
      text: [
        `Name: ${name}`,
        `Phone: ${phone || "—"}`,
        `Email: ${email || "—"}`,
        message || "No message.",
      ].join("\n"),
    });
  }

  revalidatePath("/contacts");
  revalidatePath("/dashboard");
  revalidatePath("/notifications");
  revalidatePath("/automations");
  return {
    ok: true,
    message:
      intent === "showing"
        ? "Showing request sent. The listing agent will follow up."
        : "Request sent. The listing agent will follow up.",
  };
}
