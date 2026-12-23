import Link from "next/link";
import { notFound } from "next/navigation";
import { archiveProperty, restoreProperty, updateProperty } from "@/lib/actions";
import { STAGE_LABELS } from "@/lib/constants";
import { getProperty, listPhotos } from "@/lib/data";
import { formatDate, upcomingPropertyDeadlines } from "@/lib/utils";
import { CopyPublicLink } from "@/components/copy-public-link";
import { PropertyForm } from "@/components/property-form";
import { PropertyPhotos } from "@/components/property-photos";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function PropertyDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const { saved } = await searchParams;
  const property = await getProperty(id);
  if (!property) notFound();
  const photos = await listPhotos(id);
  const deadlines = upcomingPropertyDeadlines(property);

  async function save(formData: FormData) {
    "use server";
    await updateProperty(id, formData);
  }

  async function archive() {
    "use server";
    await archiveProperty(id);
  }

  async function restore() {
    "use server";
    await restoreProperty(id);
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-primary">{property.address}</h1>
          <p className="text-muted-foreground">
            {STAGE_LABELS[property.stage]} · /p/{property.slug}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyPublicLink slug={property.slug} />
          {property.public_visible ? (
            <Button asChild variant="outline">
              <Link href={`/p/${property.slug}`} target="_blank">
                Open public page
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {saved ? (
        <p className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-950">
          Property saved.
        </p>
      ) : null}

      {deadlines.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {deadlines.map((deadline) => (
            <Badge
              key={deadline.key}
              className={
                deadline.overdue
                  ? "border-red-300 bg-red-100 text-red-950"
                  : "border-amber-300 bg-amber-100 text-amber-950"
              }
            >
              {deadline.label} {formatDate(deadline.date)}
              {deadline.overdue ? " · overdue" : " · soon"}
            </Badge>
          ))}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Photos</CardTitle>
          <p className="text-sm text-muted-foreground">
            Upload several photos, set captions, and reorder them. The first photo is the hero.
          </p>
        </CardHeader>
        <CardContent>
          <PropertyPhotos propertyId={id} address={property.address} photos={photos} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Property details</CardTitle>
        </CardHeader>
        <CardContent>
          <PropertyForm action={save} property={property} submitLabel="Save changes" />
        </CardContent>
      </Card>

      {property.archived_at ? (
        <form action={restore}>
          <Button type="submit">Restore property</Button>
        </form>
      ) : (
        <form action={archive}>
          <Button type="submit" variant="danger">
            Archive property
          </Button>
        </form>
      )}
    </div>
  );
}
