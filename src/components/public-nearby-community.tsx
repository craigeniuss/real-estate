import { Building2, Car, MapPin, ShoppingBag, Waves } from "lucide-react";
import { ListingSectionHeading } from "@/components/listing-section-heading";
import { listingFeatureLines, splitNearbyItem } from "@/lib/listing-feature-text";

const NEARBY_ICONS = [
  { match: /lake|water|shore|trail/i, icon: Waves },
  { match: /i-15|interstate|commut|drive|highway/i, icon: Car },
  { match: /hoa|amenit|pool|clubhouse|fitness|pickleball|tennis|playground/i, icon: Building2 },
  { match: /shop|dining|entertainment|restaurant|store/i, icon: ShoppingBag },
] as const;

function nearbyIcon(title: string, description: string | null) {
  const text = `${title} ${description ?? ""}`;
  return NEARBY_ICONS.find((item) => item.match.test(text))?.icon ?? MapPin;
}

export function PublicNearbyCommunity({ features }: { features: string | null }) {
  const items = listingFeatureLines(features).map(splitNearbyItem);
  if (items.length === 0) return null;

  return (
    <section
      id="nearby"
      className="scroll-mt-16 bg-white px-4 py-14 pb-28 md:px-8 md:py-16 md:pb-16"
      aria-labelledby="nearby-heading"
    >
      <div className="mx-auto max-w-5xl">
        <ListingSectionHeading
          id="nearby-heading"
          eyebrow="Location"
          title="Nearby & Community"
          description="Everyday conveniences and neighborhood amenities close to this home."
        />
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {items.map(({ title, description }) => {
            const Icon = nearbyIcon(title, description);
            return (
              <li
                key={`${title}:${description ?? ""}`}
                className="flex min-h-28 items-start gap-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-5"
              >
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg font-bold text-black">{title}</h3>
                  {description ? (
                    <p className="mt-1 text-sm leading-6 text-neutral-600 md:text-base">{description}</p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
