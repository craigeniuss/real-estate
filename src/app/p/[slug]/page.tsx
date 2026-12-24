import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { RecordPublicView } from "@/components/record-public-view";
import { PublicGallery } from "@/components/public-gallery";
import { PublicInquiry } from "@/components/public-inquiry";
import { ShareProperty } from "@/components/share-property";
import { STAGE_LABELS } from "@/lib/constants";
import { getPublicListing } from "@/lib/data";
import { mapEmbed, tourEmbedUrl } from "@/lib/tour";
import { formatCurrency, formatDate } from "@/lib/utils";

function listingDescription(address: string, notes: string | null, beds: number | null, baths: number | null) {
  if (notes?.trim()) return notes.trim().slice(0, 160);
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
    ["Beds", property.beds != null ? String(property.beds) : null],
    ["Baths", property.baths != null ? String(property.baths) : null],
    ["Square feet", property.square_feet != null ? property.square_feet.toLocaleString() : null],
    ["Stage", STAGE_LABELS[property.stage]],
    ["ERTS / BBA expiration", property.erts_bba_expiration ? formatDate(property.erts_bba_expiration) : null],
    ["Seller disclosure", property.seller_disclosure_deadline ? formatDate(property.seller_disclosure_deadline) : null],
    ["Due diligence", property.due_diligence_deadline ? formatDate(property.due_diligence_deadline) : null],
    ["Finance", property.finance_deadline ? formatDate(property.finance_deadline) : null],
    ["Appraisal", property.appraisal_deadline ? formatDate(property.appraisal_deadline) : null],
    ["Settlement", property.settlement_deadline ? formatDate(property.settlement_deadline) : null],
    ["Earnest money", property.earnest_money != null ? formatCurrency(property.earnest_money) : null],
    ["Commissions", property.commissions],
  ].filter((item): item is [string, string] => Boolean(item[1]));

  return (
    <div data-public-listing className="min-h-screen bg-white text-foreground">
      <RecordPublicView slug={property.slug} />
      <header className="flex items-center justify-between gap-3 px-4 py-4 md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          {agent.logo_url ? (
            <div className="relative h-10 w-24 shrink-0">
              <Image
                src={agent.logo_url}
                alt={agent.brokerage || "Brokerage logo"}
                fill
                sizes="96px"
                className="object-contain object-left"
                unoptimized={agent.logo_url.startsWith("http://")}
              />
            </div>
          ) : null}
          <p className="truncate font-serif text-2xl text-primary">{agent.brokerage || "INVESTable"}</p>
        </div>
        {tel ? (
          <a href={`tel:${tel}`} className="text-sm font-semibold text-primary">
            {agent.phone}
          </a>
        ) : null}
      </header>

      <PublicGallery photos={photos} address={property.address} />

      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-6 md:px-8">
        <p className="w-fit rounded-full bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground">
          {STAGE_LABELS[property.stage]}
        </p>
        <h1 className="font-serif text-4xl text-primary md:text-5xl">{property.address}</h1>
        <p className="text-3xl font-semibold">{formatCurrency(property.price)}</p>
        <p className="text-lg text-muted-foreground">
          {property.beds ?? "—"} beds · {property.baths ?? "—"} baths ·{" "}
          {property.square_feet?.toLocaleString() ?? "—"} sq ft
        </p>
      </section>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 pb-12 md:grid-cols-[1.5fr_0.9fr] md:px-8">
        <div className="grid gap-8">
          <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="font-serif text-2xl text-primary">About this home</h2>
            <p className="mt-3 whitespace-pre-wrap text-base leading-7 text-foreground">
              {property.notes?.trim() || "The listing agent can share more about this property."}
            </p>
          </section>

          <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="font-serif text-2xl text-primary">Property details</h2>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {tour ? (
            <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              <h2 className="px-6 pt-6 font-serif text-2xl text-primary">Tour</h2>
              <iframe
                title={`Tour of ${property.address}`}
                src={tour}
                className="mt-4 aspect-video w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </section>
          ) : null}

          <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="px-6 pt-6">
              <h2 className="font-serif text-2xl text-primary">Map</h2>
              <p className="mt-1 text-sm text-muted-foreground">{property.address}</p>
              {map.note ? <p className="mt-2 text-sm text-muted-foreground">{map.note}</p> : null}
            </div>
            <iframe
              title={`Map of ${property.address}`}
              src={map.src}
              className="mt-4 h-72 w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </section>
        </div>

        <aside className="grid h-fit gap-6">
          <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <PublicInquiry slug={property.slug} phone={agent.phone} />
          </section>

          <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">
              Listing agent
            </p>
            <div className="mt-4 flex items-center gap-3">
              {agent.photo_url ? (
                <div className="relative h-16 w-16 overflow-hidden rounded-full bg-muted">
                  <Image
                    src={agent.photo_url}
                    alt={agent.name || "Listing agent"}
                    fill
                    sizes="64px"
                    className="object-cover"
                    unoptimized={agent.photo_url.startsWith("http://")}
                  />
                </div>
              ) : null}
              <div>
                <h2 className="font-serif text-2xl">{agent.name || "Your agent"}</h2>
                <p className="text-muted-foreground">{agent.brokerage}</p>
              </div>
            </div>
            <div className="mt-4 grid gap-2 text-sm">
              {tel ? (
                <a href={`tel:${tel}`} className="font-semibold text-primary">
                  {agent.phone}
                </a>
              ) : null}
              {agent.email ? (
                <a href={`mailto:${agent.email}`} className="font-semibold text-primary">
                  {agent.email}
                </a>
              ) : null}
            </div>
          </section>
        </aside>
      </main>

      <footer className="border-t border-border px-4 py-8 md:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-3">
              {agent.logo_url ? (
                <div className="relative h-8 w-20">
                  <Image
                    src={agent.logo_url}
                    alt=""
                    fill
                    sizes="80px"
                    className="object-contain object-left"
                    unoptimized={agent.logo_url.startsWith("http://")}
                  />
                </div>
              ) : null}
              <p className="font-serif text-xl text-primary">{agent.brokerage || "INVESTable"}</p>
            </div>
            <p className="text-sm text-muted-foreground">
              {[agent.name, agent.phone, agent.email].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">Share this property</p>
            <ShareProperty address={property.address} />
          </div>
        </div>
      </footer>
    </div>
  );
}
