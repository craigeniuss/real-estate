"use client";

import { useActionState, useMemo, useState } from "react";
import {
  deleteRecruitingTemplate,
  saveRecruitingTemplate,
  sendRecruitingTemplate,
} from "@/lib/recruiting-actions";
import {
  RECRUITING_MERGE_TAGS,
  applyRecruitingMergeTags,
  recruitingMergeContext,
} from "@/lib/recruiting";
import type { RecruitingEmailTemplate, RecruitingProspect } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function RecruitingTemplates({
  templates,
  prospects,
  marketingReady,
  agentName,
  brokerage,
  recruitingUrl,
}: {
  templates: RecruitingEmailTemplate[];
  prospects: RecruitingProspect[];
  marketingReady: boolean;
  agentName: string;
  brokerage: string;
  recruitingUrl: string;
}) {
  const [selectedId, setSelectedId] = useState(templates[0]?.id ?? "");
  const [prospectId, setProspectId] = useState(prospects[0]?.id ?? "");
  const [sendState, sendAction, sending] = useActionState(sendRecruitingTemplate, null);
  const selected = templates.find((template) => template.id === selectedId) ?? templates[0];
  const prospect = prospects.find((item) => item.id === prospectId) ?? prospects[0];

  const preview = useMemo(() => {
    if (!selected) return { subject: "", body: "" };
    const context = recruitingMergeContext({
      prospectName: prospect?.name || "Alex Rivera",
      prospectPhone: prospect?.phone,
      prospectEmail: prospect?.email,
      stage: prospect?.stage,
      agentName,
      brokerage,
      recruitingUrl,
    });
    return {
      subject: applyRecruitingMergeTags(selected.subject, context),
      body: applyRecruitingMergeTags(selected.body, context),
    };
  }, [agentName, brokerage, prospect, recruitingUrl, selected]);

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Recruiting email templates</CardTitle>
          <p className="text-sm text-muted-foreground">
            These templates stay available for Marketing Manager. Email can already store matching
            templates named Recruiting
            {marketingReady ? ", and those copies are kept in Email." : "."} Until Marketing Manager
            can send, use the send path below.
          </p>
        </CardHeader>
        <CardContent className="grid gap-4">
          <p className="text-sm text-muted-foreground">
            Merge tags: {RECRUITING_MERGE_TAGS.map((item) => item.tag).join(", ")}
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="grid gap-2">
              {templates.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => setSelectedId(template.id)}
                  className={`rounded-md border px-3 py-2 text-left ${
                    selected?.id === template.id ? "border-primary bg-muted" : "border-border"
                  }`}
                >
                  <p className="font-semibold">{template.name}</p>
                  <p className="text-sm text-muted-foreground">{template.subject}</p>
                </button>
              ))}
            </div>
            {selected ? (
              <form action={saveRecruitingTemplate} className="grid gap-3">
                <input type="hidden" name="id" value={selected.id} />
                <Field label="Name" htmlFor="template-name">
                  <Input id="template-name" name="name" defaultValue={selected.name} required />
                </Field>
                <Field label="Subject" htmlFor="template-subject">
                  <Input id="template-subject" name="subject" defaultValue={selected.subject} required />
                </Field>
                <Field label="Body" htmlFor="template-body">
                  <Textarea
                    id="template-body"
                    name="body"
                    defaultValue={selected.body}
                    required
                    className="min-h-48"
                  />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit">Save template</Button>
                  <Button formAction={deleteRecruitingTemplate} variant="outline">
                    Delete
                  </Button>
                </div>
              </form>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>New template</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={saveRecruitingTemplate} className="grid gap-3">
            <Field label="Name" htmlFor="new-template-name">
              <Input id="new-template-name" name="name" required />
            </Field>
            <Field label="Subject" htmlFor="new-template-subject">
              <Input id="new-template-subject" name="subject" required />
            </Field>
            <Field label="Body" htmlFor="new-template-body">
              <Textarea id="new-template-body" name="body" required />
            </Field>
            <div>
              <Button type="submit">Add template</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Send a recruiting email</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          {prospects.length === 0 || !selected ? (
            <p className="text-sm text-muted-foreground">
              Add a prospect with an email address, then send a template.
            </p>
          ) : (
            <form action={sendAction} className="grid gap-3">
              <input type="hidden" name="template_id" value={selected.id} />
              <input type="hidden" name="recruiting_url" value={recruitingUrl} />
              <Field label="Prospect" htmlFor="send-prospect">
                <Select
                  id="send-prospect"
                  name="prospect_id"
                  value={prospectId}
                  onChange={(event) => setProspectId(event.target.value)}
                >
                  {prospects.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                      {item.email ? ` · ${item.email}` : " · no email"}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="rounded-md border border-border bg-background p-3">
                <p className="text-sm font-semibold">{preview.subject}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{preview.body}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={sending}>
                  {sending ? "Preparing…" : "Send or prepare email"}
                </Button>
              </div>
            </form>
          )}
          {sendState ? (
            <div className="grid gap-2 rounded-md border border-border bg-muted px-3 py-2 text-sm">
              <p>{sendState.message}</p>
              {sendState.mailto ? (
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm">
                    <a href={sendState.mailto}>Open in mail app</a>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => navigator.clipboard.writeText(`${sendState.subject}\n\n${sendState.body}`)}
                  >
                    Copy message
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
