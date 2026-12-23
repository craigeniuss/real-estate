import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addPropertyPhoto,
  deleteProperty,
  deletePropertyPhoto,
  updateProperty,
} from "@/lib/actions";
import { getProperty, listPhotos } from "@/lib/data";
import { PropertyForm } from "@/components/property-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const property = await getProperty(id);
  if (!property) notFound();
  const photos = await listPhotos(id);

  async function save(formData: FormData) {
    "use server";
    await updateProperty(id, formData);
  }

  async function remove() {
    "use server";
    await deleteProperty(id);
  }

  async function upload(formData: FormData) {
    "use server";
    await addPropertyPhoto(id, formData);
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-primary">{property.address}</h1>
          <p className="text-muted-foreground">Edit the file, deadlines, and photos.</p>
        </div>
        {property.public_visible ? (
          <Button asChild variant="outline">
            <Link href={`/p/${property.slug}`} target="_blank">
              Open public page
            </Link>
          </Button>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Photos</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo) => (
              <figure key={photo.id} className="overflow-hidden rounded-lg border border-border">
                <div className="relative aspect-[4/3] bg-muted">
                  <Image
                    src={photo.url}
                    alt={photo.caption || property.address}
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover"
                    unoptimized={photo.url.startsWith("data:")}
                  />
                </div>
                <figcaption className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span>{photo.caption || "Photo"}</span>
                  <form
                    action={async () => {
                      "use server";
                      await deletePropertyPhoto(id, photo.id);
                    }}
                  >
                    <Button type="submit" variant="ghost" size="sm">
                      Remove
                    </Button>
                  </form>
                </figcaption>
              </figure>
            ))}
          </div>
          <form action={upload} className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
            <Field label="Photo" htmlFor="photo">
              <Input id="photo" name="photo" type="file" accept="image/*" required />
            </Field>
            <Field label="Caption" htmlFor="caption">
              <Input id="caption" name="caption" />
            </Field>
            <div className="flex items-end">
              <Button type="submit">Upload photo</Button>
            </div>
          </form>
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

      <form action={remove}>
        <Button type="submit" variant="danger">
          Delete property
        </Button>
      </form>
    </div>
  );
}
