import { Building2, Car, ShoppingBag, Waves } from "lucide-react";
import { ListingSectionHeading } from "@/components/listing-section-heading";

const NEARBY = [
  {
    title: "Minutes to Utah Lake",
    description: "Quick access to the shoreline, trails, and open water.",
    icon: Waves,
  },
  {
    title: "Close to I-15",
    description: "A short drive to the interstate for commuting around Utah County.",
    icon: Car,
  },
  {
    title: "HOA amenities",
    description: "Pools, trails, clubhouse, fitness, pickleball, tennis, and playgrounds.",
    icon: Building2,
  },
  {
    title: "Shopping and entertainment",
    description: "Everyday shopping, dining, and entertainment are nearby.",
    icon: ShoppingBag,
  },
] as const;

export function PublicNearbyCommunity() {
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
          {NEARBY.map(({ title, description, icon: Icon }) => (
            <li
              key={title}
              className="flex min-h-28 items-start gap-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-5"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-black">{title}</h3>
                <p className="mt-1 text-sm leading-6 text-neutral-600 md:text-base">{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
