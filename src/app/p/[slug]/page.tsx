import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { RecordPublicView } from "@/components/record-public-view";
import { PublicAccessibilityFeatures } from "@/components/public-accessibility-features";
import { PublicGallery } from "@/components/public-gallery";
import { PublicInquiry } from "@/components/public-inquiry";
import { PublicListingActionBar } from "@/components/public-listing-action-bar";
import { PublicListingHero } from "@/components/public-listing-hero";
import { PublicListingNav } from "@/components/public-listing-nav";
import { PublicPaymentEstimator } from "@/components/public-payment-estimator";
import { ShareProperty } from "@/components/share-property";
import { STAGE_LABELS } from "@/lib/constants";
import { getPublicListing } from "@/lib/data";
import { mapEmbed, tourEmbedUrl } from "@/lib/tour";
import { formatCurrency } from "@/lib/utils";

const DISCLAIMER =
  "All the information on this public real estate page is reliable but not guaranteed. Buyer to verify all information independently before making any purchase decisions.";

function listingDescription(address: string, remarks: string | null, notes: string | null, beds: number | null, baths: number | null) {
  const copy = remarks?.trim() || notes?.trim();
  if (copy) return copy.slice(0, 160);
  const facts = [beds != null ? `${beds} beds` : null, baths != null ? `${baths} baths` : null]
    .filter(Boolean)
    .join(", ");
  return facts ? `${address}. ${facts}.` : address;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getPublicListing(slug);
  if (!listing) return { title: "Listing not found" };

  const { property, photos, agent } = listing;
  const title = `${property.address} | ${agent.brokerage || "INVESTable"}`;
  const description = listingDescription(
    property.address,
    property.remarks,
    property.notes,
    property.beds,
    property.baths,
  );
  const image = photos[0]?.url;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: image ? [{ url: image, alt: property.address }] : undefined,
    },
  };
}

export default async function PublicPropertyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = await getPublicListing(slug);
  if (!listing) notFound();

  const { property, photos, agent } = listing;
  const tel = agent.phone?.replace(/[^\d+]/g, "") ?? "";
  const map = mapEmbed(property.address);
  const tour = tourEmbedUrl(property.tour_url);
  const facts = [
    ["Price", property.price != null ? formatCurrency(property.price) : null],
    ["Status", STAGE_LABELS[property.stage]],
    ["Beds", property.beds != null ? String(property.beds) : null],
    ["Baths", property.baths != null ? String(property.baths) : null],
    ["Square feet", property.square_feet != null ? property.square_feet.toLocaleString() : null],
    ["Property type", property.property_type],
    ["Year built", property.year_built != null ? String(property.year_built) : null],
    ["Lot size", property.lot_size],
    ["Garage spaces", property.garage_spaces != null ? String(property.garage_spaces) : null],
    ["HOA fee", property.hoa_fee != null ? formatCurrency(property.hoa_fee) : null],
  ].filter((item): item is [string, string] => Boolean(item[1]));
  const sellingFeatures = property.top_selling_features?.trim() ?? "";
  const remarks = property.remarks?.trim() || property.notes?.trim() || "";

  return (
    <div data-public-listing className="min-h-screen bg-white text-neutral-800">
      <RecordPublicView slug={property.slug} />
      <PublicListingNav address={property.address} />
      <PublicListingHero photo={photos[0]} property={property} />
      <PublicGallery photos={photos} address={property.address} />

      <section id="details" className="bg-white px-4 py-16 pb-28 md:px-8 md:pb-16">
        <div className="mx-auto grid max-w-5xl gap-12">
          <div className="text-center">
            <p className="text-3xl font-semibold text-black">{formatCurrency(property.price)}</p>
            <p className="mt-3 text-lg text-neutral-600">
              {property.beds ?? "—"} beds · {property.baths ?? "—"} baths ·{" "}
              {property.square_feet?.toLocaleString() ?? "—"} sq ft
            </p>
          </div>
          <PublicPaymentEstimator price={property.price} hoaFee={property.hoa_fee} />
        </div>
      </section>

      <PublicAccessibilityFeatures />

      <section className="bg-white px-4 py-16 md:px-8">
        <div className="mx-auto grid max-w-5xl gap-12">
          {sellingFeatures ? (
            <section>
              <h2 className="mb-6 text-center text-4xl font-black !text-black">Top selling features</h2>
              <ul className="mx-auto grid max-w-3xl gap-3 text-lg leading-8">
                {sellingFeatures.split(/\n+/).map((line) => (
                  <li key={line} className="border-b border-neutral-200 pb-3">
                    {line.replace(/^[-*]\s*/, "")}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section>
            <h2 className="mb-6 text-center text-4xl font-black !text-black">Property details</h2>
            <dl className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2">
              {facts.map(([label, value]) => (
                <div key={label} className="border-b border-neutral-200 pb-3">
                  <dt className="text-sm uppercase tracking-wide text-neutral-500">{label}</dt>
                  <dd className="mt-1 text-lg font-semibold text-black">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {remarks ? (
            <section>
              <h2 className="mb-6 text-center text-4xl font-black !text-black">Remarks</h2>
              <p className="mx-auto max-w-3xl whitespace-pre-wrap text-lg leading-8 text-neutral-700">
                {remarks}
              </p>
            </section>
          ) : null}

          {tour ? (
            <section>
              <h2 className="mb-6 text-center text-4xl font-black !text-black">Tour</h2>
              <iframe
                title={`Tour of ${property.address}`}
                src={tour}
                className="aspect-video w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </section>
          ) : null}
        </div>
      </section>

      <section id="map" className="bg-neutral-50">
        <iframe
          title={`Map of ${property.address}`}
          src={map.src}
          className="h-80 w-full border-0 md:h-[30rem]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
        {map.note ? (
          <p className="px-4 py-3 text-center text-sm text-neutral-500">{map.note}</p>
        ) : null}
      </section>

      <section id="contact" className="bg-white px-4 py-16 pb-28 md:px-8 md:pb-16">
        <div className="mx-auto max-w-lg text-center">
          <h2 className="mb-2 text-4xl font-black !text-black">Contact</h2>
          <p className="mb-8 text-lg font-medium">Feel free to contact us for more details!</p>
          {agent.photo_url ? (
            <div className="relative mx-auto h-24 w-24 overflow-hidden rounded-full bg-neutral-100">
              <Image
                src={agent.photo_url}
                alt={agent.name || "Listing agent"}
                fill
                sizes="96px"
                className="object-cover object-top"
                unoptimized={agent.photo_url.startsWith("http://")}
              />
            </div>
          ) : null}
          <h3 className="mt-3 text-2xl font-bold text-black">{agent.name || "Your agent"}</h3>
          <p className="mb-2 text-xl text-neutral-700">{agent.brokerage}</p>
          {tel ? (
            <p className="text-xl">
              <a href={`tel:${tel}`} className="block leading-loose">
                {agent.phone}
              </a>
            </p>
          ) : null}
          {agent.email ? (
            <p className="text-xl">
              <a href={`mailto:${agent.email}`} className="block leading-loose underline">
                {agent.email}
              </a>
            </p>
          ) : null}
        </div>
        <div className="mx-auto mt-10 max-w-lg text-left">
          <PublicInquiry slug={property.slug} phone={agent.phone} />
        </div>
        <div className="mx-auto mt-10 max-w-lg">
          <p className="mb-2 text-center text-sm font-semibold">Share this property</p>
          <div className="flex justify-center">
            <ShareProperty address={property.address} />
          </div>
        </div>
      </section>

      <footer className="bg-black px-4 py-12 pb-28 text-center text-white md:px-8 md:pb-12">
        <div className="mx-auto flex max-w-3xl flex-col items-center">
          {agent.logo_url ? (
            <div className="relative mb-4 h-16 w-24">
              <Image
                src={agent.logo_url}
                alt=""
                fill
                sizes="96px"
                className="object-contain"
                unoptimized={agent.logo_url.startsWith("http://")}
              />
            </div>
          ) : null}
          <p className="text-lg font-semibold">{agent.brokerage || "INVESTable"}</p>
          <p className="mt-2 text-sm text-white/80">
            {[agent.name, agent.phone, agent.email].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-8 max-w-2xl text-sm leading-6 text-white/80">{DISCLAIMER}</p>
        </div>
      </footer>
      <PublicListingActionBar />
    </div>
  );
}
