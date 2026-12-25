import { LISTING_CALL_TEL } from "@/lib/listing-contact";

export function PublicListingActionBar() {
  return (
    <div
      data-listing-action-bar
      className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white px-3 pt-2 text-neutral-800 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] md:hidden"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      <div className="flex items-stretch gap-2">
        <a
          href="#showing"
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground"
        >
          Schedule a Showing
        </a>
        <a
          href={`tel:${LISTING_CALL_TEL}`}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-primary px-4 text-sm font-semibold text-primary"
        >
          Call
        </a>
        <a
          href="#contact"
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-neutral-300 px-3 text-sm font-semibold text-neutral-800"
        >
          Contact
        </a>
      </div>
    </div>
  );
}
