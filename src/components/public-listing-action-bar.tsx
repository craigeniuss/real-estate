"use client";

import { useEffect, useState } from "react";

const CALL_TEL = "+18018641655";

export function PublicListingActionBar() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("top");
    if (!hero) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(!entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      data-listing-action-bar
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-white/15 bg-black px-3 pt-2 text-white shadow-[0_-8px_24px_rgba(0,0,0,0.28)] transition-transform duration-200 md:hidden ${
        visible ? "translate-y-0" : "pointer-events-none translate-y-full"
      }`}
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
      aria-hidden={!visible}
    >
      <div className="flex items-stretch gap-2">
        <a
          href="#showing"
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground"
        >
          Schedule a Showing
        </a>
        <a
          href={`tel:${CALL_TEL}`}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-white/70 px-4 text-sm font-semibold text-white"
        >
          Call
        </a>
        <a
          href="#info"
          className="inline-flex min-h-11 items-center justify-center rounded-md border border-white/40 px-3 text-sm font-semibold text-white"
        >
          Request Info
        </a>
      </div>
    </div>
  );
}
