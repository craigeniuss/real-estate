import {
  AirVent,
  Bath,
  CookingPot,
  DoorOpen,
  MoveHorizontal,
  Warehouse,
} from "lucide-react";

const FEATURES = [
  { label: "Barrier-free ground-floor access", icon: DoorOpen },
  { label: "Lowered counters & seated-use kitchen", icon: CookingPot },
  { label: "Wheel-in shower", icon: Bath },
  { label: "Extra-wide doorways and hallways", icon: MoveHorizontal },
  { label: "Seamless no-step garage access", icon: Warehouse },
  { label: "Full HVAC air scrubber", icon: AirVent },
] as const;

export function PublicAccessibilityFeatures() {
  return (
    <section
      id="accessibility"
      className="bg-black px-4 py-14 pb-28 text-white md:px-8 md:pb-14"
      aria-labelledby="accessibility-heading"
    >
      <div className="mx-auto max-w-5xl">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-white/70">
          Fully Accessible Home
        </p>
        <h2
          id="accessibility-heading"
          className="mt-3 text-center text-4xl font-black !text-white"
        >
          Accessibility Features
        </h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ label, icon: Icon }) => (
            <li
              key={label}
              className="flex min-h-24 items-start gap-3 rounded-lg border border-white/20 bg-white/5 p-4"
            >
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-white text-black">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="pt-2 text-base font-semibold leading-6 text-white">{label}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
