import type { Metadata } from "next";
import Image from "next/image";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ListingSectionHeading } from "@/components/listing-section-heading";
import { RecordPublicView } from "@/components/record-public-view";
import { PublicAccessibilityFeatures } from "@/components/public-accessibility-features";
import { PublicAgentContact } from "@/components/public-agent-contact";
import { PublicGallery } from "@/components/public-gallery";
import { PublicInquiry } from "@/components/public-inquiry";
import { PublicListingActionBar } from "@/components/public-listing-action-bar";
import { PublicListingHero } from "@/components/public-listing-hero";
import { PublicListingMapPanel } from "@/components/public-listing-map-panel";
import { PublicListingNav } from "@/components/public-listing-nav";
import { PublicNearbyCommunity } from "@/components/public-nearby-community";
import { PublicPaymentEstimator } from "@/components/public-payment-estimator";
import { ShareProperty } from "@/components/share-property";
import { STAGE_LABELS } from "@/lib/constants";
import { getPublicListing } from "@/lib/data";
import { geocodeListingAddress } from "@/lib/geocode";
import { hasListingFeatures } from "@/lib/listing-feature-text";
import { LISTING_BROKERAGE, LISTING_CALL_LABEL } from "@/lib/listing-contact";
import { listingJsonLd, serializeJsonLd } from "@/lib/listing-jsonld";
import { tourEmbedUrl } from "@/lib/tour";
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

async function listingOrigin() {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  if (!host) return "";
  const proto = headerList.get("x-forwarded-proto") ?? (host.includes("localhost") ? "http" : "https");
  return `${proto}://${host}`;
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
  const title = `${property.address} | ${agent.brokerage || LISTING_BROKERAGE}`;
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
  const tour = tourEmbedUrl(property.tour_url);
  const location = await geocodeListingAddress(property.address);
  const origin = await listingOrigin();
  const jsonLd = listingJsonLd({ property, photos, origin });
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
  const showAccessibility = hasListingFeatures(property.accessibility_features);
  const showNearby = hasListingFeatures(property.nearby_community);

  return (
    <div data-public-listing className="min-h-screen bg-white text-neutral-800">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <RecordPublicView slug={property.slug} />
      <PublicListingNav address={property.address} showNearby={showNearby} />
      <PublicListingHero
        photo={photos[0]}
        property={property}
        showAccessibleBadge={showAccessibility}
      />
      <PublicGallery photos={photos} address={property.address} />

      <section id="details" className="scroll-mt-16 bg-white px-4 py-14 pb-28 md:px-8 md:py-16 md:pb-16">
        <div className="mx-auto grid max-w-5xl gap-10">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">This home</p>
            <p className="mt-3 text-4xl font-black tracking-tight text-black md:text-5xl">
              {formatCurrency(property.price)}
            </p>
            <p className="mt-3 text-lg text-neutral-600 md:text-xl">
              {property.beds ?? "—"} beds · {property.baths ?? "—"} baths ·{" "}
              {property.square_feet?.toLocaleString() ?? "—"} sq ft
            </p>
          </div>
          <PublicPaymentEstimator price={property.price} hoaFee={property.hoa_fee} />
        </div>
      </section>

      <PublicAccessibilityFeatures features={property.accessibility_features} />

      <section className="bg-white px-4 py-14 md:px-8 md:py-16">
        <div className="mx-auto grid max-w-5xl gap-14">
          {sellingFeatures ? (
            <section>
              <ListingSectionHeading eyebrow="Highlights" title="Top selling features" />
              <ul className="mx-auto mt-8 grid max-w-3xl gap-3 text-base leading-7 md:text-lg md:leading-8">
                {sellingFeatures.split(/\n+/).map((line) => (
                  <li key={line} className="border-b border-neutral-200 pb-3">
                    {line.replace(/^[-*]\s*/, "")}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section>
            <ListingSectionHeading eyebrow="Overview" title="Property details" />
            <dl className="mx-auto mt-8 grid max-w-3xl gap-4 sm:grid-cols-2">
              {facts.map(([label, value]) => (
                <div key={label} className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-neutral-500">{label}</dt>
                  <dd className="mt-1 text-lg font-semibold text-black">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {remarks ? (
            <section>
              <ListingSectionHeading eyebrow="About" title="Remarks" />
              <p className="mx-auto mt-8 max-w-3xl whitespace-pre-wrap text-base leading-7 text-neutral-700 md:text-lg md:leading-8">
                {remarks}
              </p>
            </section>
          ) : null}

          {tour ? (
            <section>
              <ListingSectionHeading eyebrow="Media" title="Tour" />
              <iframe
                title={`Tour of ${property.address}`}
                src={tour}
                className="mt-8 aspect-video w-full rounded-2xl"
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </section>
          ) : null}
        </div>
      </section>

      <section id="map" className="scroll-mt-16 bg-white px-4 py-14 md:px-8 md:py-16">
        <div className="mx-auto max-w-5xl">
          <ListingSectionHeading
            eyebrow="Find it"
            title="Map"
            description="Interactive OpenStreetMap view for this listing address."
          />
          <div className="mt-8">
            <PublicListingMapPanel address={property.address} location={location} />
          </div>
        </div>
      </section>

      <PublicNearbyCommunity features={property.nearby_community} />

      <section id="contact" className="scroll-mt-16 bg-white px-4 py-14 pb-28 md:px-8 md:py-16 md:pb-16">
        <div className="mx-auto max-w-5xl">
          <ListingSectionHeading
            eyebrow="Get in touch"
            title="Contact"
            description="Call, email, or send a showing request for this home."
          />
          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start">
            <PublicAgentContact photoUrl={agent.photo_url} email={agent.email} bio={agent.bio} />
            <PublicInquiry slug={property.slug} />
          </div>
          <div className="mx-auto mt-10 max-w-lg">
            <p className="mb-3 text-center text-sm font-semibold text-neutral-700">Share this property</p>
            <div className="flex justify-center">
              <ShareProperty address={property.address} />
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-neutral-200 bg-white px-4 py-12 pb-28 text-center text-neutral-800 md:px-8 md:pb-12">
        <div className="mx-auto flex max-w-3xl flex-col items-center">
          {agent.logo_url ? (
            <div className="relative mb-4 h-16 w-24">
              <Image
                src={agent.logo_url}
                alt=""
                fill
                loading="lazy"
                sizes="96px"
                className="object-contain"
                unoptimized={agent.logo_url.startsWith("http://")}
              />
            </div>
          ) : null}
          <p className="text-lg font-semibold text-primary">{LISTING_BROKERAGE}</p>
          <p className="mt-2 text-sm text-neutral-600">
            {["Craig Collette", LISTING_CALL_LABEL, agent.email].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-4 text-sm">
            <a href="/recruiting" className="font-semibold text-primary underline">
              Careers: join the brokerage
            </a>
          </p>
          <p className="mt-8 max-w-2xl text-sm leading-6 text-neutral-600">{DISCLAIMER}</p>
        </div>
      </footer>
      <PublicListingActionBar />
    </div>
  );
}
