import Image from "next/image";
import { LISTING_CALL_LABEL, LISTING_CALL_TEL } from "@/lib/listing-contact";
import { listingPhotoAlt } from "@/lib/listing-photo-alt";
import type { Property, PropertyPhoto } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

function splitAddress(address: string) {
  const [street, ...rest] = address.split(",").map((part) => part.trim());
  return { street: street || address, locality: rest.join(", ") };
}

function listingStats(beds: number | null, baths: number | null, squareFeet: number | null) {
  return [
    beds != null ? `${beds} bed` : null,
    baths != null ? `${baths} bath` : null,
    squareFeet != null ? `${squareFeet.toLocaleString()} sq ft` : null,
  ].filter((item): item is string => Boolean(item));
}

export function PublicListingHero({
  photo,
  property,
  showAccessibleBadge = false,
}: {
  photo: PropertyPhoto | undefined;
  property: Pick<Property, "address" | "price" | "beds" | "baths" | "square_feet">;
  showAccessibleBadge?: boolean;
}) {
  const { street, locality } = splitAddress(property.address);
  const stats = listingStats(property.beds, property.baths, property.square_feet);
  const price = property.price != null ? formatCurrency(property.price) : null;
  const photoUrl = photo?.url ?? "";
  const unoptimized = photoUrl.startsWith("data:") || photoUrl.startsWith("http://");

  return (
    <section id="top" className="scroll-mt-16 bg-white px-4 pb-10 pt-24 text-neutral-800 md:px-8 md:pb-16 md:pt-28">
      <div className="mx-auto w-full max-w-5xl">
        {showAccessibleBadge ? (
          <p className="inline-flex items-center rounded-full border border-primary/30 bg-white px-3 py-1 text-xs font-semibold tracking-wide text-primary">
            Fully Accessible Home
          </p>
        ) : null}
        <h1
          className={`${showAccessibleBadge ? "mt-4 " : ""}text-4xl font-black leading-tight tracking-tight !text-primary md:text-6xl`}
        >
          {street}
        </h1>
        {locality ? (
          <p className="mt-2 text-lg font-medium text-neutral-700 md:text-2xl">{locality}</p>
        ) : null}
        {price ? <p className="mt-5 text-3xl font-semibold tracking-tight text-black md:text-5xl">{price}</p> : null}
        {stats.length > 0 ? (
          <p className="mt-3 text-lg font-medium text-neutral-800 md:text-2xl">{stats.join(" · ")}</p>
        ) : null}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <a
            href="#showing"
            className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-6 text-base font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            Schedule a Showing
          </a>
          <a
            href={`tel:${LISTING_CALL_TEL}`}
            className="inline-flex h-12 items-center justify-center rounded-md border border-primary px-6 text-base font-semibold text-primary hover:bg-neutral-50"
          >
            Call {LISTING_CALL_LABEL}
          </a>
        </div>
        {photo ? (
          <div className="relative mt-10 aspect-[16/10] overflow-hidden rounded-2xl bg-neutral-100">
            <Image
              src={photo.url}
              alt={listingPhotoAlt(photo, property.address, 0)}
              fill
              preload
              fetchPriority="high"
              sizes="(min-width: 1280px) 1024px, 100vw"
              className="object-cover"
              unoptimized={unoptimized}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
