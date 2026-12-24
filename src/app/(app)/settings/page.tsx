import Image from "next/image";
import { headers } from "next/headers";
import { saveProfile, uploadBrokerageLogo, uploadProfilePhoto } from "@/lib/actions";
import { getProfile } from "@/lib/data";
import { getGrokbotConnection, readShownGrokbotKey } from "@/lib/grokbot";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";
import { GrokbotSettings } from "@/components/grokbot-settings";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; grokbot?: string }>;
}) {
  const { saved, grokbot } = await searchParams;
  const profile = await getProfile();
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
          Name, contact, photo, brokerage, and logo appear on public property pages.
        </p>
      </div>
      {saved ? (
        <p className="rounded-md border border-primary bg-muted px-3 py-2 text-sm text-foreground">
          Settings saved.
        </p>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Agent photo</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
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
      </div>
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
