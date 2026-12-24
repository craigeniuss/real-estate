import { saveContactAutomationFacts } from "@/lib/automation-actions";
import type { AutomationLog, ContactAutomationFacts } from "@/lib/automations";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";

export function ContactAutomationPanel({
  contactId,
  facts,
  logs,
  ready,
  contactAnniversary,
  recruitingType,
}: {
  contactId: string;
  facts: ContactAutomationFacts | null;
  logs: AutomationLog[];
  ready: boolean;
  contactAnniversary: string | null;
  recruitingType: boolean;
}) {
  async function save(formData: FormData) {
    "use server";
    await saveContactAutomationFacts(contactId, formData);
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Automation dates</CardTitle>
        </CardHeader>
        <CardContent>
          {ready ? (
            <form action={save} className="grid gap-4">
              <Field label="Closing date" htmlFor="closing_date">
                <Input
                  id="closing_date"
                  name="closing_date"
                  type="date"
                  defaultValue={facts?.closing_date ?? ""}
                />
              </Field>
              <Field label="Home anniversary" htmlFor="home_anniversary">
                <Input
                  id="home_anniversary"
                  name="home_anniversary"
                  type="date"
                  defaultValue={contactAnniversary ?? facts?.home_anniversary ?? ""}
                />
              </Field>
              <p className="text-sm text-muted-foreground">
                Home anniversary also lives on the contact record. Sequences use that date.
              </p>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  name="recruiting"
                  defaultChecked={recruitingType || Boolean(facts?.recruiting)}
                />
                Recruiting prospect
              </label>
              <p className="text-sm text-muted-foreground">
                This also marks the contact as Recruiting Prospect.
              </p>
              <div>
                <Button type="submit">Save automation dates</Button>
              </div>
            </form>
          ) : (
            <p className="text-sm text-muted-foreground">
              Closing dates need the automations SQL migration. Home anniversary and recruiting
              type stay on the contact record.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Automated actions</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          {logs.map((log) => (
            <article key={log.id} className="rounded-md border border-border px-3 py-2">
              <p className="text-xs font-semibold text-muted-foreground">
                {new Date(log.created_at).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}{" "}
                · {log.channel} · {log.status.replace("_", " ")}
              </p>
              <p className="mt-1 text-sm">{log.detail || log.message_preview || log.automation_kind}</p>
            </article>
          ))}
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No automated actions on this contact yet.</p>
          ) : null}
        </CardContent>
      </Card>
    </>
  );
}
