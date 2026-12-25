"use client";

import Link from "next/link";
import { useState } from "react";

const BASE_LINKS = [
  { href: "#images", label: "Images" },
  { href: "#details", label: "Details" },
  { href: "#map", label: "Map" },
  { href: "#contact", label: "Contact" },
];

export function PublicListingNav({
  address,
  showNearby = false,
}: {
  address: string;
  showNearby?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const links = showNearby
    ? [
        ...BASE_LINKS.slice(0, 3),
        { href: "#nearby", label: "Nearby" },
        BASE_LINKS[3],
      ]
    : BASE_LINKS;

  return (
    <header className="fixed top-0 z-40 w-full border-b border-neutral-200 bg-white text-neutral-800">
      <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" className="shrink-0 text-xs font-semibold uppercase tracking-wide text-primary hover:text-primary-hover">
            Home
          </Link>
          <a href="#top" className="truncate text-sm font-semibold uppercase tracking-wide text-neutral-900 md:text-base">
            {address}
          </a>
        </div>
        <button
          type="button"
          className="rounded p-1 md:hidden"
          aria-label="Toggle navigation"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="block h-0.5 w-6 bg-neutral-800" />
          <span className="mt-1.5 block h-0.5 w-6 bg-neutral-800" />
          <span className="mt-1.5 block h-0.5 w-6 bg-neutral-800" />
        </button>
        <nav className="hidden items-center gap-6 md:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-semibold uppercase tracking-wider text-neutral-800 hover:text-primary"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
      {open ? (
        <nav className="grid gap-1 border-t border-neutral-200 px-4 py-3 md:hidden">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="py-2 text-sm font-semibold uppercase tracking-wider text-neutral-800"
              onClick={() => setOpen(false)}
            >
              {link.label}
            </a>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
