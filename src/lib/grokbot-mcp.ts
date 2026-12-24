import { contactsForGrokbotKey, morningDigestForGrokbotKey } from "@/lib/grokbot";
import type { Contact } from "@/lib/types";

type JsonRpc = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

const TOOLS = [
  {
    name: "list_contacts",
    description:
      "List contacts for the INVESTable account that owns this Grokbot connection. Read only.",
    inputSchema: {
      type: "object",
      properties: {
        include_archived: {
          type: "boolean",
          description: "Include archived contacts. Defaults to false.",
        },
      },
    },
  },
  {
    name: "search_contacts",
    description: "Search this account's contacts by name, phone, email, or notes.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search text." },
      },
      required: ["query"],
    },
  },
  {
    name: "get_contact",
    description: "Get one contact from this account by id.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Contact id." },
      },
      required: ["id"],
    },
  },
  {
    name: "morning_digest",
    description:
      "Read the latest morning summary for this account: new leads, follow-ups due today, listings needing attention, and recruiting prospects to contact.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
];

function publicContact(contact: Contact) {
  return {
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
  };
}

function rpcResult(id: JsonRpc["id"], result: unknown) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function rpcError(id: JsonRpc["id"], code: number, message: string) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

function haystack(contact: Contact) {
  return [contact.name, contact.phone, contact.phone_2, contact.email, contact.email_2, contact.notes, contact.source, contact.tier, ...contact.types]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export async function handleGrokbotMcp(apiKey: string, body: JsonRpc) {
  const method = body.method ?? "";

  if (method === "initialize") {
    return rpcResult(body.id, {
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "investable-grokbot", version: "1.0.0" },
    });
  }

  if (method === "notifications/initialized" || method === "ping") {
    return body.id === undefined ? null : rpcResult(body.id, {});
  }

  if (method === "tools/list") {
    return rpcResult(body.id, { tools: TOOLS });
  }

  if (method !== "tools/call") {
    return rpcError(body.id, -32601, `Method not found: ${method}`);
  }

  const contacts = await contactsForGrokbotKey(apiKey);
  if (!contacts) {
    return rpcError(body.id, -32001, "Invalid or revoked Grokbot key.");
  }

  const name = String(body.params?.name ?? "");
  const args = (body.params?.arguments ?? {}) as Record<string, unknown>;
  const active = contacts.filter((contact) => !contact.archived_at);

  if (name === "list_contacts") {
    const includeArchived = Boolean(args.include_archived);
    const rows = (includeArchived ? contacts : active).map(publicContact);
    return rpcResult(body.id, {
      content: [{ type: "text", text: JSON.stringify({ contacts: rows }, null, 2) }],
    });
  }

  if (name === "search_contacts") {
    const query = String(args.query ?? "")
      .trim()
      .toLowerCase();
    const rows = contacts.filter((contact) => haystack(contact).includes(query)).map(publicContact);
    return rpcResult(body.id, {
      content: [{ type: "text", text: JSON.stringify({ contacts: rows }, null, 2) }],
    });
  }

  if (name === "morning_digest") {
    const digest = await morningDigestForGrokbotKey(apiKey);
    return rpcResult(body.id, {
      content: [
        {
          type: "text",
          text: digest || "No morning summary has been prepared yet. Turn on the morning digest in Automations and run it.",
        },
      ],
    });
  }

  if (name === "get_contact") {
    const id = String(args.id ?? "");
    const contact = contacts.find((item) => item.id === id);
    if (!contact) {
      return rpcResult(body.id, {
        isError: true,
        content: [{ type: "text", text: "Contact not found on this account." }],
      });
    }
    return rpcResult(body.id, {
      content: [{ type: "text", text: JSON.stringify({ contact: publicContact(contact) }, null, 2) }],
    });
  }

  return rpcError(body.id, -32602, `Unknown tool: ${name}`);
}
