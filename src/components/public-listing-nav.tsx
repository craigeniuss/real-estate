"use client";

import { useState } from "react";

const LINKS = [
  { href: "#images", label: "Images" },
  { href: "#details", label: "Details" },
  { href: "#map", label: "Map" },
  { href: "#nearby", label: "Nearby" },
  { href: "#contact", label: "Contact" },
];

export function PublicListingNav({ address }: { address: string }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed top-0 z-40 w-full bg-black text-white">
      <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-8">
        <a href="#top" className="truncate text-sm font-semibold uppercase tracking-wide md:text-base">
          {address}
        </a>
        <button
          type="button"
          className="rounded p-1 md:hidden"
          aria-label="Toggle navigation"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="block h-0.5 w-6 bg-white" />
          <span className="mt-1.5 block h-0.5 w-6 bg-white" />
          <span className="mt-1.5 block h-0.5 w-6 bg-white" />
        </button>
        <nav className="hidden items-center gap-6 md:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-semibold uppercase tracking-wider hover:opacity-75"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
      {open ? (
        <nav className="grid gap-1 border-t border-white/20 px-4 py-3 md:hidden">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="py-2 text-sm font-semibold uppercase tracking-wider"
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
