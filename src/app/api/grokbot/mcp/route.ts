import { contactsForGrokbotKey, readBearerToken } from "@/lib/grokbot";
import { handleGrokbotMcp } from "@/lib/grokbot-mcp";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept, Mcp-Session-Id, x-api-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: cors });
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

export async function GET() {
  return json(
    {
      name: "INVESTable Grokbot contacts",
      transport: "streamable-http",
      auth: "Authorization: Bearer <account Grokbot key>",
    },
    200,
  );
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return json({ error: "Supabase is not configured." }, 503);
  }

  const apiKey = readBearerToken(request);
  if (!apiKey) {
    return json({ error: "A valid Grokbot API key is required." }, 401);
  }

  const owner = await contactsForGrokbotKey(apiKey);
  if (!owner) {
    return json({ error: "A valid Grokbot API key is required." }, 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ jsonrpc: "2.0", error: { code: -32700, message: "Parse error" }, id: null }, 400);
  }

  const messages = Array.isArray(body) ? body : [body];
  const results = [];
  for (const message of messages) {
    const result = await handleGrokbotMcp(apiKey, message ?? {});
    if (result) results.push(result);
  }

  if (results.length === 0) {
    return new Response(null, { status: 202, headers: cors });
  }

  return json(Array.isArray(body) ? results : results[0]);
}
