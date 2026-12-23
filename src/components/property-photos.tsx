import Image from "next/image";
import {
  addPropertyPhotos,
  deletePropertyPhoto,
  makePropertyPhotoHero,
  movePropertyPhoto,
  updatePropertyPhotoCaption,
} from "@/lib/actions";
import type { PropertyPhoto } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";

export function PropertyPhotos({
  propertyId,
  address,
  photos,
}: {
  propertyId: string;
  address: string;
  photos: PropertyPhoto[];
}) {
  async function upload(formData: FormData) {
    "use server";
    await addPropertyPhotos(propertyId, formData);
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-4">
        {photos.map((photo, index) => {
          async function saveCaption(formData: FormData) {
            "use server";
            await updatePropertyPhotoCaption(propertyId, photo.id, formData);
          }
          async function moveUp() {
            "use server";
            await movePropertyPhoto(propertyId, photo.id, "up");
          }
          async function moveDown() {
            "use server";
            await movePropertyPhoto(propertyId, photo.id, "down");
          }
          async function makeHero() {
            "use server";
            await makePropertyPhotoHero(propertyId, photo.id);
          }
          async function remove() {
            "use server";
            await deletePropertyPhoto(propertyId, photo.id);
          }

          return (
            <figure key={photo.id} className="overflow-hidden rounded-lg border border-border">
              <div className="relative aspect-[4/3] bg-muted">
                <Image
                  src={photo.url}
                  alt={photo.caption || address}
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                  unoptimized={photo.url.startsWith("data:") || photo.url.startsWith("http://")}
                />
              </div>
              <figcaption className="grid gap-3 px-3 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold">
                    {index === 0 ? "Hero photo" : `Photo ${index + 1}`}
                  </span>
                </div>
                <form action={saveCaption} className="grid gap-2 sm:grid-cols-[1fr_auto]">
                  <Field label="Caption" htmlFor={`caption-${photo.id}`}>
                    <Input
                      id={`caption-${photo.id}`}
                      name="caption"
                      defaultValue={photo.caption ?? ""}
                    />
                  </Field>
                  <div className="flex items-end">
                    <Button type="submit" variant="outline" size="sm">
                      Save caption
                    </Button>
                  </div>
                </form>
                <div className="flex flex-wrap gap-2">
                  <form action={moveUp}>
                    <Button type="submit" variant="outline" size="sm" disabled={index === 0}>
                      Move up
                    </Button>
                  </form>
                  <form action={moveDown}>
                    <Button
                      type="submit"
                      variant="outline"
                      size="sm"
                      disabled={index === photos.length - 1}
                    >
                      Move down
                    </Button>
                  </form>
                  {index > 0 ? (
                    <form action={makeHero}>
                      <Button type="submit" variant="outline" size="sm">
                        Make hero
                      </Button>
                    </form>
                  ) : null}
                  <form action={remove}>
                    <Button type="submit" variant="ghost" size="sm">
                      Remove
                    </Button>
                  </form>
                </div>
              </figcaption>
            </figure>
          );
        })}
        {photos.length === 0 ? (
          <p className="text-sm text-muted-foreground">No photos yet. The first photo becomes the hero.</p>
        ) : null}
      </div>

      <form action={upload} className="grid gap-3">
        <Field label="Upload photos" htmlFor="photos">
          <Input id="photos" name="photos" type="file" accept="image/*" multiple required />
        </Field>
        <div>
          <Button type="submit">Upload photos</Button>
        </div>
      </form>
    </div>
  );
}
