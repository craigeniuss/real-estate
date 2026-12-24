"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getGrokbotConnection, grokbotGenerationConfig } from "@/lib/grokbot";
import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Property } from "@/lib/types";

function propertyFacts(property: Property) {
  return [
    `Address: ${property.address}`,
    property.price != null ? `Price: ${property.price}` : null,
    property.beds != null ? `Beds: ${property.beds}` : null,
    property.baths != null ? `Baths: ${property.baths}` : null,
    property.square_feet != null ? `Square feet: ${property.square_feet}` : null,
    property.property_type ? `Property type: ${property.property_type}` : null,
    property.year_built != null ? `Year built: ${property.year_built}` : null,
    property.lot_size ? `Lot size: ${property.lot_size}` : null,
    property.garage_spaces != null ? `Garage spaces: ${property.garage_spaces}` : null,
    property.hoa_fee != null ? `HOA fee: ${property.hoa_fee}` : null,
    property.stage ? `Stage: ${property.stage}` : null,
    property.notes ? `Internal notes: ${property.notes}` : null,
    property.remarks ? `Remarks: ${property.remarks}` : null,
    property.top_selling_features
      ? `Current top selling features: ${property.top_selling_features}`
      : null,
    property.accessibility_features
      ? `Accessibility features: ${property.accessibility_features}`
      : null,
    property.nearby_community
      ? `Nearby and community: ${property.nearby_community}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function saveTopSellingFeatures(propertyId: string, formData: FormData) {
  const user = await requireUser();
  const supabase = await createClient();
  const text = String(formData.get("top_selling_features") ?? "").trim();
  const { data: existing } = await supabase
    .from("properties")
    .select("slug")
    .eq("id", propertyId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!existing) throw new Error("Property not found.");
  const { error } = await supabase
    .from("properties")
    .update({
      top_selling_features: text || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", propertyId)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidatePath(`/properties/${propertyId}`);
  revalidatePath(`/p/${existing.slug}`);
  redirect(`/properties/${propertyId}?saved=1`);
}

export async function generateTopSellingFeatures(propertyId: string) {
  const user = await requireUser();
  const connection = await getGrokbotConnection();
  if (!connection) {
    redirect(`/properties/${propertyId}?features=connect`);
  }

  const config = grokbotGenerationConfig();
  if (!config) {
    redirect(`/properties/${propertyId}?features=missing-key`);
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("properties")
    .select("*")
    .eq("id", propertyId)
    .eq("user_id", user.id)
    .maybeSingle();
  const property = data as Property | null;
  if (!property) throw new Error("Property not found.");

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.4,
      messages: [
        {
          role: "system",
          content:
            "You write concise real-estate listing copy. Use only the facts provided. Do not invent rooms, finishes, schools, or neighborhood claims that are not in the facts. Return plain text with short lines, one selling point per line.",
        },
        {
          role: "user",
          content: `Write the top selling features and useful details for this specific property.\n\n${propertyFacts(property)}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    redirect(`/properties/${propertyId}?features=generate-failed`);
  }

  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = payload.choices?.[0]?.message?.content?.trim() ?? "";
  if (!text) {
    redirect(`/properties/${propertyId}?features=generate-failed`);
  }

  const { error } = await supabase
    .from("properties")
    .update({
      top_selling_features: text,
      updated_at: new Date().toISOString(),
    })
    .eq("id", propertyId)
    .eq("user_id", user.id);
  if (error) throw new Error(error.message);

  revalidatePath(`/properties/${propertyId}`);
  revalidatePath(`/p/${property.slug}`);
  redirect(`/properties/${propertyId}?saved=1`);
}
