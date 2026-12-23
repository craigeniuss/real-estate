import Image from "next/image";
import { saveProfile, uploadProfilePhoto } from "@/lib/actions";
import { getProfile } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";

export default async function SettingsPage() {
  const profile = await getProfile();

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-serif text-3xl text-primary">Profile</h1>
        <p className="text-muted-foreground">
          These details appear on public property pages.
        </p>
      </div>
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
          <form action={uploadProfilePhoto} className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <Field label="Upload photo" htmlFor="photo">
              <Input id="photo" name="photo" type="file" accept="image/*" required />
            </Field>
            <div className="flex items-end">
              <Button type="submit">Save photo</Button>
            </div>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Agent contact</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={saveProfile} className="grid gap-4 md:grid-cols-2">
            <Field label="Name" htmlFor="name">
              <Input id="name" name="name" defaultValue={profile?.name ?? ""} />
            </Field>
            <Field label="Brokerage" htmlFor="brokerage">
              <Input id="brokerage" name="brokerage" defaultValue={profile?.brokerage ?? ""} />
            </Field>
            <Field label="Phone" htmlFor="phone">
              <Input id="phone" name="phone" defaultValue={profile?.phone ?? ""} />
            </Field>
            <Field label="Email" htmlFor="email">
              <Input id="email" name="email" type="email" defaultValue={profile?.email ?? ""} />
            </Field>
            <div className="md:col-span-2">
              <Button type="submit">Save profile</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
