import Image from "next/image";
import { notFound } from "next/navigation";
import { Mail, Phone } from "lucide-react";
import { getPublicListing } from "@/lib/data";
import { STAGE_LABELS } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export default async function PublicPropertyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = await getPublicListing(slug);
  if (!listing) notFound();

  const { property, photos, agent } = listing;
  const hero = photos[0];
  const rest = photos.slice(1);
  const tel = agent.phone?.replace(/[^\d+]/g, "");

  return (
    <div className="min-h-screen bg-[#f7f5f1] text-[#12202e]">
      <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-4 py-4 md:px-8">
        <p className="font-serif text-xl text-white">
          {agent.brokerage || "Northline"}
        </p>
        {tel ? (
          <Button asChild variant="accent" size="sm">
            <a href={`tel:${tel}`}>Call agent</a>
          </Button>
        ) : null}
      </header>

      <section className="relative min-h-[72vh] bg-[#16344a]">
        {hero ? (
          <Image
            src={hero.url}
            alt={hero.caption || property.address}
            fill
            priority
            sizes="100vw"
            className="object-cover"
            unoptimized={hero.url.startsWith("data:")}
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/20" />
        <div className="relative mx-auto flex min-h-[72vh] max-w-6xl flex-col justify-end px-4 pb-10 pt-24 md:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-white/90">
            {STAGE_LABELS[property.stage]}
          </p>
          <h1 className="mt-2 max-w-3xl font-serif text-4xl text-white md:text-6xl">
            {property.address}
          </h1>
          <p className="mt-3 text-2xl font-semibold text-white">
            {formatCurrency(property.price)}
          </p>
          <p className="mt-2 text-white/90">
            {property.beds ?? "—"} beds · {property.baths ?? "—"} baths ·{" "}
            {property.square_feet?.toLocaleString() ?? "—"} sq ft
          </p>
        </div>
      </section>

      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1.6fr_0.8fr] md:px-8">
        <div className="grid gap-8">
          {rest.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {rest.map((photo) => (
                <figure key={photo.id} className="overflow-hidden rounded-xl bg-white">
                  <div className="relative aspect-[4/3]">
                    <Image
                      src={photo.url}
                      alt={photo.caption || property.address}
                      fill
                      sizes="(min-width: 640px) 50vw, 100vw"
                      className="object-cover"
                      unoptimized={photo.url.startsWith("data:")}
                    />
                  </div>
                  {photo.caption ? (
                    <figcaption className="px-3 py-2 text-sm text-[#3d4c5c]">
                      {photo.caption}
                    </figcaption>
                  ) : null}
                </figure>
              ))}
            </div>
          ) : null}

          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="font-serif text-2xl">About this home</h2>
            <p className="mt-3 whitespace-pre-wrap text-base leading-7 text-[#243140]">
              {property.notes || "Details available from the listing agent."}
            </p>
          </section>
        </div>

        <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm md:sticky md:top-6">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#0f6b5c]">
            Listing agent
          </p>
          <h2 className="mt-2 font-serif text-2xl">{agent.name || "Your agent"}</h2>
          <p className="text-[#3d4c5c]">{agent.brokerage}</p>
          <div className="mt-5 grid gap-3">
            {tel ? (
              <Button asChild size="lg" variant="accent">
                <a href={`tel:${tel}`}>
                  <Phone className="h-4 w-4" />
                  {agent.phone}
                </a>
              </Button>
            ) : null}
            {agent.email ? (
              <Button asChild size="lg" variant="outline">
                <a href={`mailto:${agent.email}?subject=${encodeURIComponent(property.address)}`}>
                  <Mail className="h-4 w-4" />
                  Email about this home
                </a>
              </Button>
            ) : null}
          </div>
        </aside>
      </main>
    </div>
  );
}
