import { headers } from "next/headers";
import { createRecruitingProspect } from "@/lib/recruiting-actions";
import {
  ensureRecruitingWorkspace,
  listRecruitingProspects,
  listRecruitingTemplates,
  marketingManagerAvailable,
} from "@/lib/recruiting-data";
import { getProfile } from "@/lib/data";
import { RECRUITING_LICENSE_OPTIONS } from "@/lib/recruiting";
import { CopyRecruitingLink } from "@/components/copy-recruiting-link";
import { RecruitingPipeline } from "@/components/recruiting-pipeline";
import { RecruitingTemplates } from "@/components/recruiting-templates";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/field";

export default async function RecruitingPage() {
  const ready = await ensureRecruitingWorkspace();
  const [prospects, templates, marketingReady, profile] = await Promise.all([
    ready.ready ? listRecruitingProspects() : Promise.resolve([]),
    ready.ready ? listRecruitingTemplates() : Promise.resolve([]),
    ready.ready ? marketingManagerAvailable() : Promise.resolve(false),
    getProfile(),
  ]);
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") || headerStore.get("host") || "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") || "http";
  const recruitingUrl = `${proto}://${host}/recruiting`;

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-primary">Recruiting</h1>
          <p className="text-muted-foreground">
            Pipeline for agents considering the brokerage. Public interest forms create a contact
            typed Recruiting Prospect.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyRecruitingLink />
          <Button asChild variant="outline">
            <a href="/recruiting" target="_blank" rel="noreferrer">
              View public page
            </a>
          </Button>
        </div>
      </div>

      {!ready.ready ? (
        <p className="rounded-md border border-primary bg-muted px-3 py-2 text-sm">{ready.message}</p>
      ) : null}

      <RecruitingPipeline prospects={prospects} />

      <Card>
        <CardHeader>
          <CardTitle>Add a prospect</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createRecruitingProspect} className="grid gap-4 md:grid-cols-2">
            <Field label="Name" htmlFor="prospect-name">
              <Input id="prospect-name" name="name" required />
            </Field>
            <Field label="Phone" htmlFor="prospect-phone">
              <Input id="prospect-phone" name="phone" type="tel" />
            </Field>
            <Field label="Email" htmlFor="prospect-email">
              <Input id="prospect-email" name="email" type="email" />
            </Field>
            <Field label="License status" htmlFor="prospect-license">
              <Select id="prospect-license" name="license_status" defaultValue="">
                <option value="">Select one</option>
                {RECRUITING_LICENSE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Experience" htmlFor="prospect-experience">
              <Input id="prospect-experience" name="experience" />
            </Field>
            <div className="md:col-span-2">
              <Field label="Notes" htmlFor="prospect-notes">
                <Textarea id="prospect-notes" name="notes" />
              </Field>
            </div>
            <div>
              <Button type="submit" disabled={!ready.ready}>
                Add to New
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {ready.ready ? (
        <RecruitingTemplates
          templates={templates}
          prospects={prospects}
          marketingReady={marketingReady}
          agentName={profile?.name || "the team"}
          brokerage={profile?.brokerage || "INVESTable"}
          recruitingUrl={recruitingUrl}
        />
      ) : null}
    </div>
  );
}
