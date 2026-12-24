import { connectGrokbot, disconnectGrokbot } from "@/lib/grokbot-actions";
import type { GrokbotConnection } from "@/lib/grokbot";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function GrokbotSettings({
  connection,
  shownKey,
  origin,
  status,
}: {
  connection: GrokbotConnection | null;
  shownKey: string | null;
  origin: string;
  status?: string;
}) {
  const contactsUrl = `${origin}/api/grokbot/contacts`;
  const mcpUrl = `${origin}/api/grokbot/mcp`;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Grokbot</CardTitle>
        <p className="text-sm text-muted-foreground">
          Connect Grokbot to this account so it can read your contacts through a private key.
          Contacts stay closed to the public.
        </p>
      </CardHeader>
      <CardContent className="grid gap-4">
        {status === "connected" ? (
          <p className="rounded-md border border-primary bg-muted px-3 py-2 text-sm">
            Grokbot is connected to this account.
          </p>
        ) : null}
        {status === "disconnected" ? (
          <p className="rounded-md border border-primary bg-muted px-3 py-2 text-sm">
            Grokbot is disconnected. The previous key no longer reads contacts.
          </p>
        ) : null}
        {shownKey ? (
          <div className="grid gap-2 rounded-md border border-primary bg-muted px-3 py-3 text-sm">
            <p className="font-semibold">Copy this key now. It is shown once.</p>
            <code className="break-all">{shownKey}</code>
            <p>
              Send it as <code>Authorization: Bearer</code> to the contacts API or the MCP server.
            </p>
          </div>
        ) : null}
        {connection ? (
          <div className="grid gap-2 text-sm">
            <p>
              Connected with key starting <span className="font-semibold">{connection.key_prefix}</span>
              .
            </p>
            <p className="text-muted-foreground">
              Contacts API: <code>{contactsUrl}</code>
            </p>
            <p className="text-muted-foreground">
              MCP server for Grok custom connectors: <code>{mcpUrl}</code>
            </p>
            <p className="text-muted-foreground">
              In Grok, add a custom MCP connector with that MCP URL and this account key. Grok.com
              custom connectors may ask for OAuth; this app currently authenticates with the account
              key.
            </p>
            <form action={disconnectGrokbot}>
              <Button type="submit" variant="outline">
                Disconnect Grokbot
              </Button>
            </form>
          </div>
        ) : (
          <form action={connectGrokbot}>
            <Button type="submit">Add Grokbot to this account</Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
