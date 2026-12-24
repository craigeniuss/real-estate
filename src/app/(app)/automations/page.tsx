import Link from "next/link";
import { getAutomationsPageData } from "@/lib/automations";
import { runMorningDigestNow, saveAutomation, saveSequence } from "@/lib/automation-actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/field";
import { EmptyState } from "@/components/empty-state";

export default async function AutomationsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const { saved } = await searchParams;
  const data = await getAutomationsPageData();

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-serif text-3xl text-primary">Automations</h1>
        <p className="text-muted-foreground">
          Turn follow-up on or off, edit the message, and keep a record on each contact.
        </p>
      </div>

      {saved ? (
        <p className="rounded-md border border-primary bg-muted px-3 py-2 text-sm text-foreground">
          Saved.
        </p>
      ) : null}

      {!data.ready ? (
        <Card>
          <CardHeader>
            <CardTitle>Setup needed</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Run the automations SQL migration, then refresh this page.
            </p>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Sending</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm">
          <p>
            Email: {data.emailReady ? "Ready to send." : data.emailNotice}
          </p>
          <p>
            Text: {data.smsReady ? "Ready to send." : data.smsNotice}
          </p>
          <p className="text-muted-foreground">
            You can still turn automations on and save the message. If a provider is missing, the
            contact log records that sending needs that provider.
          </p>
        </CardContent>
      </Card>

      {data.digest ? (
        <Card>
          <CardHeader>
            <CardTitle>Morning summary / Grokbot digest</CardTitle>
            <p className="text-sm text-muted-foreground">
              Lists new leads, follow-ups due today, listings needing attention, and recruiting
              prospects to contact. Grokbot can read the latest digest after it runs.
            </p>
          </CardHeader>
          <CardContent className="grid gap-4">
            <form action={saveAutomation} className="grid gap-4">
              <input type="hidden" name="kind" value="morning_digest" />
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" name="enabled" defaultChecked={data.digest.enabled} />
                Turn on
              </label>
              <Field label="Prepare after this hour (UTC)" htmlFor="digest_hour">
                <Input
                  id="digest_hour"
                  name="digest_hour"
                  type="number"
                  min={0}
                  max={23}
                  defaultValue={data.digest.digest_hour}
                />
              </Field>
              <div>
                <Button type="submit">Save morning summary</Button>
              </div>
            </form>
            <form action={runMorningDigestNow}>
              <Button type="submit" variant="outline">
                Run summary now
              </Button>
            </form>
            {data.digest.last_digest ? (
              <pre className="whitespace-pre-wrap rounded-md border border-border bg-background px-3 py-2 text-sm">
                {data.digest.last_digest}
              </pre>
            ) : (
              <DigestPreview preview={data.preview} />
            )}
          </CardContent>
        </Card>
      ) : null}

      {data.leadReply ? (
        <Card>
          <CardHeader>
            <CardTitle>Website lead reply</CardTitle>
            <p className="text-sm text-muted-foreground">
              When a new lead comes in from a public listing page, send an email. Text is optional.
              Use {"{{first_name}}"}, {"{{address}}"}, and {"{{agent_name}}"}.
            </p>
          </CardHeader>
          <CardContent>
            <form action={saveAutomation} className="grid gap-4">
              <input type="hidden" name="kind" value="website_lead_reply" />
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" name="enabled" defaultChecked={data.leadReply.enabled} />
                Turn on
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" name="send_email" defaultChecked={data.leadReply.send_email} />
                Send email
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" name="send_sms" defaultChecked={data.leadReply.send_sms} />
                Also send a text
              </label>
              <Field label="Email subject" htmlFor="lead_subject">
                <Input
                  id="lead_subject"
                  name="email_subject"
                  defaultValue={data.leadReply.email_subject}
                />
              </Field>
              <Field label="Email message" htmlFor="lead_body">
                <Textarea
                  id="lead_body"
                  name="email_body"
                  defaultValue={data.leadReply.email_body}
                />
              </Field>
              <Field label="Text message" htmlFor="lead_sms">
                <Textarea id="lead_sms" name="sms_body" defaultValue={data.leadReply.sms_body} />
              </Field>
              <div>
                <Button type="submit">Save lead reply</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4">
        <div>
          <h2 className="font-serif text-2xl text-primary">Trigger sequences</h2>
          <p className="text-sm text-muted-foreground">
            Set a closing date or home anniversary on the contact. Edit the example messages below.
          </p>
        </div>
        {data.sequences.map((sequence) => (
          <Card key={sequence.id}>
            <CardHeader>
              <CardTitle>{sequence.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <SequenceForm sequence={sequence} />
            </CardContent>
          </Card>
        ))}
        {data.ready ? (
          <Card>
            <CardHeader>
              <CardTitle>Add a sequence</CardTitle>
            </CardHeader>
            <CardContent>
              <SequenceForm />
            </CardContent>
          </Card>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent automated actions</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          {data.logs.length === 0 ? (
            <EmptyState
              title="No automated actions yet"
              detail="When an automation runs, it is logged here and on the contact."
            />
          ) : (
            data.logs.map((log) => (
              <article key={log.id} className="rounded-md border border-border px-3 py-2">
                <p className="text-xs font-semibold text-muted-foreground">
                  {new Date(log.created_at).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}{" "}
                  · {log.channel} · {log.status.replace("_", " ")}
                </p>
                <p className="mt-1 text-sm">{log.detail || log.message_preview || log.automation_kind}</p>
                {log.contact_id ? (
                  <Link href={`/contacts/${log.contact_id}`} className="text-sm font-semibold text-primary">
                    Open contact
                  </Link>
                ) : null}
              </article>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function DigestPreview({
  preview,
}: {
  preview: Awaited<ReturnType<typeof getAutomationsPageData>>["preview"];
}) {
  if (!preview) {
    return <p className="text-sm text-muted-foreground">The summary appears after you run it.</p>;
  }
  return (
    <div className="grid gap-3">
      <DigestList title="New leads" items={preview.new_leads} />
      <DigestList title="Follow-ups due today" items={preview.follow_ups} />
      <DigestList title="Listings needing attention" items={preview.listings} />
      <DigestList title="Recruiting prospects to contact" items={preview.recruiting} />
    </div>
  );
}

function DigestList({
  title,
  items,
}: {
  title: string;
  items: { id: string; href: string; label: string; detail: string }[];
}) {
  return (
    <div>
      <p className="text-sm font-semibold">{title}</p>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">None</p>
      ) : (
        <ul className="mt-1 grid gap-1">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={item.href} className="text-sm hover:underline">
                {item.label} · {item.detail}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SequenceForm({
  sequence,
}: {
  sequence?: {
    id: string;
    name: string;
    enabled: boolean;
    trigger_kind: string;
    delay_days: number;
    send_email: boolean;
    send_sms: boolean;
    email_subject: string;
    email_body: string;
    sms_body: string;
  };
}) {
  const suffix = sequence?.id ?? "new";
  return (
    <form action={saveSequence} className="grid gap-4">
      {sequence ? <input type="hidden" name="id" value={sequence.id} /> : null}
      <Field label="Name" htmlFor={`seq_name_${suffix}`}>
        <Input id={`seq_name_${suffix}`} name="name" defaultValue={sequence?.name ?? ""} required />
      </Field>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" name="enabled" defaultChecked={sequence?.enabled ?? false} />
        Turn on
      </label>
      <Field label="When" htmlFor={`seq_trigger_${suffix}`}>
        <Select
          id={`seq_trigger_${suffix}`}
          name="trigger_kind"
          defaultValue={sequence?.trigger_kind ?? "days_after_closing"}
        >
          <option value="days_after_closing">Days after closing</option>
          <option value="home_anniversary">Home anniversary</option>
        </Select>
      </Field>
      <Field label="Wait this many days" htmlFor={`seq_delay_${suffix}`}>
        <Input
          id={`seq_delay_${suffix}`}
          name="delay_days"
          type="number"
          min={0}
          defaultValue={sequence?.delay_days ?? 30}
        />
      </Field>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" name="send_email" defaultChecked={sequence?.send_email ?? true} />
        Send email
      </label>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" name="send_sms" defaultChecked={sequence?.send_sms ?? false} />
        Also send a text
      </label>
      <Field label="Email subject" htmlFor={`seq_subject_${suffix}`}>
        <Input
          id={`seq_subject_${suffix}`}
          name="email_subject"
          defaultValue={sequence?.email_subject ?? ""}
        />
      </Field>
      <Field label="Email message" htmlFor={`seq_body_${suffix}`}>
        <Textarea
          id={`seq_body_${suffix}`}
          name="email_body"
          defaultValue={sequence?.email_body ?? ""}
        />
      </Field>
      <Field label="Text message" htmlFor={`seq_sms_${suffix}`}>
        <Textarea id={`seq_sms_${suffix}`} name="sms_body" defaultValue={sequence?.sms_body ?? ""} />
      </Field>
      <div>
        <Button type="submit">{sequence ? "Save sequence" : "Add sequence"}</Button>
      </div>
    </form>
  );
}
