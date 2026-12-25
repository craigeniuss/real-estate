import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PublicWebsiteLeadForm } from "@/components/public-website-lead-form";
import { Button } from "@/components/ui/button";
import { getPublicSite } from "@/lib/data";
import {
  LISTING_AGENT_NAME,
  LISTING_BROKERAGE,
  LISTING_CALL_LABEL,
  LISTING_CALL_TEL,
  PUBLIC_TESTIMONIALS,
  resolveAgentBio,
  resolveAgentBioLong,
} from "@/lib/listing-contact";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = {
  title: `${LISTING_AGENT_NAME} | ${LISTING_BROKERAGE}`,
  description: `${LISTING_AGENT_NAME} with ${LISTING_BROKERAGE}. Listing alerts, home values, and a public listing site.`,
};

function photoUnoptimized(url: string) {
  return url.startsWith("data:") || url.startsWith("http://") || url.startsWith("/");
}

export default async function HomePage() {
  const site = await getPublicSite();
  const photoUrl = site.agent.photo_url;
  const email = site.agent.email;
  const homesSold = site.homes_sold;
  const salesVolume = site.sales_volume;
  const agentBio = resolveAgentBio(site.agent.bio);
  const agentBioLong = resolveAgentBioLong(site.agent.bio_long);

  return (
    <div data-public-site className="min-h-screen bg-white text-neutral-800">
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur md:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <a href="#top" className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">INVESTable</p>
            <p className="truncate text-sm font-semibold text-black md:text-base">{LISTING_AGENT_NAME}</p>
          </a>
          <nav className="hidden items-center gap-4 text-sm font-semibold text-neutral-700 md:flex">
            <a href="#about" className="hover:text-primary">
              About
            </a>
            <a href="#listings" className="hover:text-primary">
              Listings
            </a>
            <a href="#buyers" className="hover:text-primary">
              Buyers
            </a>
            <a href="#sellers" className="hover:text-primary">
              Sellers
            </a>
            <Link href="/recruiting" className="hover:text-primary">
              Agents
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <a
              href={`tel:${LISTING_CALL_TEL}`}
              className="hidden min-h-10 items-center rounded-md border border-primary px-3 text-sm font-semibold text-primary sm:inline-flex"
            >
              Call
            </a>
            <Button asChild size="sm" variant="outline">
              <Link href="/login">Agent sign in</Link>
            </Button>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="bg-white px-4 py-12 md:px-8 md:py-16">
          <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                {LISTING_BROKERAGE}
              </p>
              <h1 className="mt-3 text-4xl font-black leading-tight tracking-tight text-black md:text-5xl">
                Buy, sell, or join the team with {LISTING_AGENT_NAME}.
              </h1>
              <p className="mt-4 max-w-xl text-lg leading-8 text-neutral-600">{agentBio}</p>
              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                <Button asChild size="lg" className="w-full">
                  <a href="#buyers">Get listing alerts</a>
                </Button>
                <Button asChild size="lg" variant="outline" className="w-full">
                  <a href="#sellers">What&apos;s my home worth?</a>
                </Button>
                <Button asChild size="lg" variant="outline" className="w-full">
                  <Link href="/recruiting">Join the team</Link>
                </Button>
              </div>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Talk with Craig</p>
              <p className="mt-2 text-2xl font-black text-black">{LISTING_CALL_LABEL}</p>
              <p className="mt-2 text-sm leading-6 text-neutral-600">
                Call, request listing alerts, or ask for a home value. Every form creates a contact for follow-up.
              </p>
              <div className="mt-5 grid gap-3">
                <a
                  href={`tel:${LISTING_CALL_TEL}`}
                  className="inline-flex min-h-12 items-center justify-center rounded-md bg-primary px-4 text-base font-semibold text-primary-foreground"
                >
                  Call {LISTING_CALL_LABEL}
                </a>
                {email ? (
                  <a
                    href={`mailto:${email}`}
                    className="inline-flex min-h-12 items-center justify-center rounded-md border border-primary px-4 text-base font-semibold text-primary"
                  >
                    {email}
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="scroll-mt-20 px-4 py-14 md:px-8 md:py-16">
          <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-[auto_minmax(0,1fr)] md:items-start">
            {photoUrl ? (
              <div className="relative mx-auto h-40 w-40 overflow-hidden rounded-full bg-neutral-200 md:mx-0 md:h-48 md:w-48">
                <Image
                  src={photoUrl}
                  alt={`${LISTING_AGENT_NAME}, ${LISTING_BROKERAGE}`}
                  fill
                  sizes="192px"
                  className="object-cover object-top"
                  unoptimized={photoUnoptimized(photoUrl)}
                />
              </div>
            ) : (
              <div
                className="mx-auto flex h-40 w-40 items-center justify-center rounded-full border-2 border-dashed border-neutral-300 bg-neutral-50 text-center text-xs font-semibold uppercase tracking-wide text-neutral-500 md:mx-0 md:h-48 md:w-48"
                role="img"
                aria-label={`Photo placeholder for ${LISTING_AGENT_NAME}`}
              >
                Photo
                <br />
                coming soon
              </div>
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Agent bio</p>
              <h2 className="mt-2 text-3xl font-black text-black md:text-4xl">{LISTING_AGENT_NAME}</h2>
              <p className="mt-2 text-sm font-medium text-neutral-500">{LISTING_BROKERAGE}</p>
              <p className="mt-4 max-w-2xl text-base leading-7 text-neutral-700 md:text-lg md:leading-8">
                {agentBioLong}
              </p>
              <dl className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Homes sold</dt>
                  <dd className="mt-1 text-2xl font-black text-black">{homesSold.toLocaleString()}</dd>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                    Total sales volume
                  </dt>
                  <dd className="mt-1 text-2xl font-black text-black">{formatCurrency(salesVolume)}</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section id="listings" className="scroll-mt-20 bg-white px-4 py-14 md:px-8 md:py-16">
          <div className="mx-auto max-w-5xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Available now</p>
            <h2 className="mt-2 text-3xl font-black text-black">Public listings</h2>
            {site.listings.length === 0 ? (
              <p className="mt-4 text-base text-neutral-600">
                New listings appear here when they are marked public. Ask for listing alerts to hear first.
              </p>
            ) : (
              <div className="mt-8 grid gap-5 sm:grid-cols-2">
                {site.listings.map((listing) => (
                  <Link
                    key={listing.slug}
                    href={`/p/${listing.slug}`}
                    className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm hover:border-primary"
                  >
                    <div className="relative aspect-[16/10] bg-neutral-200">
                      {listing.photo_url ? (
                        <Image
                          src={listing.photo_url}
                          alt={listing.address}
                          fill
                          sizes="(min-width: 640px) 50vw, 100vw"
                          className="object-cover"
                          unoptimized={photoUnoptimized(listing.photo_url)}
                        />
                      ) : null}
                    </div>
                    <div className="p-4">
                      <p className="text-lg font-black text-black">{formatCurrency(listing.price)}</p>
                      <p className="mt-1 text-sm text-neutral-600">{listing.address}</p>
                      <p className="mt-2 text-sm text-neutral-500">
                        {listing.beds ?? "—"} beds · {listing.baths ?? "—"} baths ·{" "}
                        {listing.square_feet?.toLocaleString() ?? "—"} sq ft
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="px-4 py-14 md:px-8 md:py-16">
          <div className="mx-auto max-w-5xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Social proof</p>
            <h2 className="mt-2 text-3xl font-black text-black">Recent client comments</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {PUBLIC_TESTIMONIALS.map((item) => (
                <blockquote
                  key={item.name}
                  className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5"
                >
                  <p className="text-base leading-7 text-neutral-700">“{item.quote}”</p>
                  <footer className="mt-4 text-sm font-semibold text-black">
                    {item.name}
                    <span className="mt-1 block font-medium text-neutral-500">{item.detail}</span>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white px-4 py-14 md:px-8 md:py-16">
          <div className="mx-auto grid max-w-5xl gap-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Start here</p>
              <h2 className="mt-2 text-3xl font-black text-black">Tell Craig what you need</h2>
              <p className="mt-3 max-w-2xl text-base leading-7 text-neutral-600">
                Buyer and seller forms save a Lead contact with source Website. Agent applications go to recruiting and stay Recruiting Prospect contacts.
              </p>
            </div>

            <div id="buyers" className="scroll-mt-24 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-7">
              <h3 className="text-2xl font-black text-black">Get listing alerts</h3>
              <p className="mt-2 text-sm leading-6 text-neutral-600">
                Buyers can ask for new listings that match their search.
              </p>
              <div className="mt-6">
                <PublicWebsiteLeadForm intent="listing_alerts" />
              </div>
            </div>

            <div id="sellers" className="scroll-mt-24 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-7">
              <h3 className="text-2xl font-black text-black">What&apos;s my home worth?</h3>
              <p className="mt-2 text-sm leading-6 text-neutral-600">
                Sellers can request a current value conversation for a specific address.
              </p>
              <div className="mt-6">
                <PublicWebsiteLeadForm intent="home_value" />
              </div>
            </div>

            <div id="agents" className="scroll-mt-24 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm md:p-7">
              <h3 className="text-2xl font-black text-black">Join the team</h3>
              <p className="mt-2 text-sm leading-6 text-neutral-600">
                Agents can apply to work with {LISTING_BROKERAGE}. The recruiting form creates a Recruiting Prospect contact.
              </p>
              <div className="mt-6">
                <Button asChild size="lg">
                  <Link href="/recruiting">Open the recruiting page</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-200 bg-white px-4 py-12 text-center text-neutral-800 md:px-8">
        <p className="text-lg font-semibold text-primary">{LISTING_BROKERAGE}</p>
        <p className="mt-2 text-sm text-neutral-600">
          {[LISTING_AGENT_NAME, LISTING_CALL_LABEL, email].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-6">
          <Link href="/login" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
            Agent sign in
          </Link>
        </p>
      </footer>

      <div
        className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white px-3 pt-2 text-neutral-800 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] md:hidden"
        style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
      >
        <div className="grid grid-cols-3 gap-2">
          <a
            href="#buyers"
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-2 text-center text-xs font-semibold text-primary-foreground"
          >
            Listing alerts
          </a>
          <a
            href="#sellers"
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-primary px-2 text-center text-xs font-semibold text-primary"
          >
            Home worth
          </a>
          <a
            href={`tel:${LISTING_CALL_TEL}`}
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-neutral-300 px-2 text-center text-xs font-semibold text-neutral-800"
          >
            Call
          </a>
        </div>
      </div>
      <div className="h-20 md:hidden" aria-hidden="true" />
    </div>
  );
}
