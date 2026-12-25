import {
  AirVent,
  Bath,
  Check,
  CookingPot,
  DoorOpen,
  MoveHorizontal,
  Warehouse,
} from "lucide-react";
import { ListingSectionHeading } from "@/components/listing-section-heading";
import { listingFeatureLines } from "@/lib/listing-feature-text";

const FEATURE_ICONS = [
  { match: /barrier-free|ground-floor/i, icon: DoorOpen },
  { match: /counter|kitchen|seated-use/i, icon: CookingPot },
  { match: /shower|bath/i, icon: Bath },
  { match: /doorway|hallway|wide/i, icon: MoveHorizontal },
  { match: /garage|no-step/i, icon: Warehouse },
  { match: /hvac|air scrubber|air/i, icon: AirVent },
] as const;

function featureIcon(label: string) {
  return FEATURE_ICONS.find((item) => item.match.test(label))?.icon ?? Check;
}

export function PublicAccessibilityFeatures({ features }: { features: string | null }) {
  const items = listingFeatureLines(features);
  if (items.length === 0) return null;

  return (
    <section
      id="accessibility"
      className="bg-white px-4 py-14 pb-28 text-neutral-800 md:px-8 md:pb-14"
      aria-labelledby="accessibility-heading"
    >
      <div className="mx-auto max-w-5xl">
        <ListingSectionHeading
          id="accessibility-heading"
          eyebrow="Fully Accessible Home"
          title="Accessibility Features"
          tone="light"
        />
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((label) => {
            const Icon = featureIcon(label);
            return (
              <li
                key={label}
                className="flex min-h-24 items-start gap-3 rounded-lg border border-neutral-200 bg-white p-4"
              >
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="pt-2 text-base font-semibold leading-6 text-neutral-900">{label}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
