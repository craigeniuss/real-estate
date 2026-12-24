"use server";

import { revalidatePath } from "next/cache";
import { getPublicListing, getPublicSite } from "@/lib/data";
import { WEBSITE_LEAD_SOURCES, type WebsiteLeadIntent } from "@/lib/listing-contact";
import { emailProviderConfigured, sendLeadEmail } from "@/lib/notify-agent";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { PublicLeadResult } from "@/lib/types";

function missingLeadSetup(message: string) {
  return /submit_website_lead|get_public_site|source|schema cache|could not find the function/i.test(
    message,
  );
}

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

function isWebsiteIntent(value: string): value is WebsiteLeadIntent {
  return value === "listing_alerts" || value === "home_value";
}

export async function submitWebsiteLead(
  _previous: PublicLeadResult | null,
  formData: FormData,
): Promise<PublicLeadResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      message: "Inquiries can be saved after Supabase is configured.",
    };
  }

  const intent = String(formData.get("intent") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const detail = String(formData.get("detail") ?? "").trim();

  if (!isWebsiteIntent(intent)) {
    return { ok: false, message: "Choose a form and try again." };
  }
  if (!name) {
    return { ok: false, message: "Name is required." };
  }
  if (intent === "listing_alerts" && !email) {
    return { ok: false, message: "Enter an email so listing alerts can be sent." };
  }
  if (!phone && !email) {
    return { ok: false, message: "Enter a phone number or an email." };
  }
  if (intent === "home_value" && !detail) {
    return { ok: false, message: "Enter the property address." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("submit_website_lead", {
    p_intent: intent,
    p_name: name,
    p_phone: phone,
    p_email: email,
    p_message: message,
    p_detail: detail,
  });

  if (error) {
    return {
      ok: false,
      message: missingLeadSetup(error.message)
        ? "Website inquiries need the public site SQL. Run that script, then try again."
        : error.message,
    };
  }

  const site = await getPublicSite();
  if (site.agent.email && emailProviderConfigured()) {
    await sendLeadEmail({
      to: site.agent.email,
      subject: WEBSITE_LEAD_SOURCES[intent],
      text: [
        `Source: Website`,
        `Form: ${WEBSITE_LEAD_SOURCES[intent]}`,
        `Name: ${name}`,
        `Phone: ${phone || "—"}`,
        `Email: ${email || "—"}`,
        detail ? `Detail: ${detail}` : null,
        message || "No message.",
      ]
        .filter(Boolean)
        .join("\n"),
    });
  }

  revalidatePath("/contacts");
  revalidatePath("/dashboard");
  revalidatePath("/notifications");
  revalidatePath("/automations");

  const success: Record<WebsiteLeadIntent, string> = {
    listing_alerts: "You are on the listing alert list. Craig will follow up.",
    home_value: "Home value request sent. Craig will follow up.",
  };

  return { ok: true, message: success[intent] };
}
