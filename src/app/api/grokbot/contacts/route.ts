import { contactsForGrokbotKey, readBearerToken } from "@/lib/grokbot";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

function unauthorized() {
  return Response.json({ error: "A valid Grokbot API key is required." }, { status: 401 });
}

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return Response.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const apiKey = readBearerToken(request);
  if (!apiKey) return unauthorized();

  try {
    const contacts = await contactsForGrokbotKey(apiKey);
    if (!contacts) return unauthorized();
    const url = new URL(request.url);
    const includeArchived = url.searchParams.get("include_archived") === "1";
    const rows = includeArchived ? contacts : contacts.filter((contact) => !contact.archived_at);
    return Response.json({
      contacts: rows.map((contact) => ({
        id: contact.id,
        name: contact.name,
        status: contact.status,
        last_touch: contact.last_touch,
        follow_up_date: contact.follow_up_date,
        phone: contact.phone,
        phone_2: contact.phone_2,
        email: contact.email,
        email_2: contact.email_2,
        notes: contact.notes,
        group_id: contact.group_id,
        archived_at: contact.archived_at,
        created_at: contact.created_at,
        updated_at: contact.updated_at,
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read contacts.";
    return Response.json({ error: message }, { status: 500 });
  }
}
