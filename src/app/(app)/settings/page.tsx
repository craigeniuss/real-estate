import Image from "next/image";
import { headers } from "next/headers";
import {
  saveAgentBio,
  saveProfile,
  uploadBrokerageLogo,
  uploadProfilePhoto,
} from "@/lib/actions";
import { getAgentSalesStats, getProfile } from "@/lib/data";
import { getGrokbotConnection, readShownGrokbotKey } from "@/lib/grokbot";
import { LISTING_AGENT_BIO, LISTING_AGENT_BIO_LONG } from "@/lib/listing-contact";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/field";
import { GrokbotSettings } from "@/components/grokbot-settings";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; grokbot?: string }>;
}) {
  const { saved, grokbot } = await searchParams;
  const [profile, salesStats] = await Promise.all([getProfile(), getAgentSalesStats()]);
  let connection = null;
  let shownKey: string | null = null;
  let grokbotError: string | null = null;
  try {
    connection = await getGrokbotConnection();
    shownKey = grokbot === "connected" ? await readShownGrokbotKey() : null;
  } catch (error) {
    grokbotError =
      error instanceof Error
        ? error.message
        : "Grokbot settings need the latest database migration.";
  }
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") || headerStore.get("host") || "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") || "http";
  const origin = `${proto}://${host}`;

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-serif text-3xl text-primary">Settings</h1>
        <p className="text-muted-foreground">
          Name, contact, photo, brokerage, logo, and agent bio appear on the public site.
        </p>
      </div>
      {saved ? (
        <p className="rounded-md border border-primary bg-muted px-3 py-2 text-sm text-foreground">
          Settings saved.
        </p>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Agent Bio</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6">
          <p className="text-sm text-muted-foreground">
            Photo, description, and sales stats appear on the public homepage and listing pages.
            Sales stats come from listings marked sold.
          </p>
          <div className="grid gap-4 md:grid-cols-[auto_minmax(0,1fr)] md:items-start">
            {profile?.photo_url ? (
              <div className="relative h-28 w-28 overflow-hidden rounded-full bg-muted">
                <Image
                  src={profile.photo_url}
                  alt={profile.name || "Agent photo"}
                  fill
                  sizes="112px"
                  className="object-cover"
                  unoptimized={profile.photo_url.startsWith("http://")}
                />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No photo yet.</p>
            )}
            <form action={uploadProfilePhoto} className="grid gap-3">
              <Field label="Upload photo" htmlFor="photo">
                <Input id="photo" name="photo" type="file" accept="image/*" required />
              </Field>
              <div>
                <Button type="submit">Save photo</Button>
              </div>
            </form>
          </div>
          <form action={saveAgentBio} className="grid gap-4">
            <Field label="Short description" htmlFor="bio">
              <Textarea
                id="bio"
                name="bio"
                defaultValue={profile?.bio?.trim() || LISTING_AGENT_BIO}
              />
            </Field>
            <Field label="Full description" htmlFor="bio_long">
              <Textarea
                id="bio_long"
                name="bio_long"
                className="min-h-32"
                defaultValue={profile?.bio_long?.trim() || LISTING_AGENT_BIO_LONG}
              />
            </Field>
            <div>
              <Button type="submit">Save bio</Button>
            </div>
          </form>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-md border border-border bg-muted px-4 py-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Homes sold
              </dt>
              <dd className="mt-1 text-2xl font-semibold text-foreground">
                {salesStats.homes_sold.toLocaleString()}
              </dd>
            </div>
            <div className="rounded-md border border-border bg-muted px-4 py-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Total sales volume
              </dt>
              <dd className="mt-1 text-2xl font-semibold text-foreground">
                {formatCurrency(salesStats.sales_volume)}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Brokerage logo</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          {profile?.logo_url ? (
            <div className="relative h-20 w-40 overflow-hidden rounded-md bg-muted">
              <Image
                src={profile.logo_url}
                alt={profile.brokerage || "Brokerage logo"}
                fill
                sizes="160px"
                className="object-contain"
                unoptimized={profile.logo_url.startsWith("http://")}
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No logo yet.</p>
          )}
          <form action={uploadBrokerageLogo} className="grid gap-3">
            <Field label="Upload logo" htmlFor="logo">
              <Input id="logo" name="logo" type="file" accept="image/*" required />
            </Field>
            <div>
              <Button type="submit">Save logo</Button>
            </div>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Agent and brokerage</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={saveProfile} className="grid gap-4 md:grid-cols-2">
            <Field label="Agent name" htmlFor="name">
              <Input id="name" name="name" defaultValue={profile?.name ?? ""} />
            </Field>
            <Field label="Brokerage name" htmlFor="brokerage">
              <Input id="brokerage" name="brokerage" defaultValue={profile?.brokerage ?? ""} />
            </Field>
            <Field label="Phone" htmlFor="phone">
              <Input id="phone" name="phone" defaultValue={profile?.phone ?? ""} />
            </Field>
            <Field label="Email" htmlFor="email">
              <Input id="email" name="email" type="email" defaultValue={profile?.email ?? ""} />
            </Field>
            <div className="md:col-span-2">
              <Button type="submit">Save settings</Button>
            </div>
          </form>
        </CardContent>
      </Card>
      {grokbotError ? (
        <Card>
          <CardHeader>
            <CardTitle>Grokbot</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Run the Grokbot SQL migration before connecting. {grokbotError}
            </p>
          </CardContent>
        </Card>
      ) : (
        <GrokbotSettings
          connection={connection}
          shownKey={shownKey}
          origin={origin}
          status={grokbot}
        />
      )}
    </div>
  );
}
