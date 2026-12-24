"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { PropertyPhoto } from "@/lib/types";

function splitAddress(address: string) {
  const [street, ...rest] = address.split(",").map((part) => part.trim());
  return { street: street || address, locality: rest.join(", ") };
}

export function PublicGallery({
  photos,
  address,
}: {
  photos: PropertyPhoto[];
  address: string;
}) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const current = photos[active];
  const { street, locality } = splitAddress(address);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
      if (event.key === "ArrowRight") setActive((index) => (index + 1) % photos.length);
      if (event.key === "ArrowLeft") {
        setActive((index) => (index - 1 + photos.length) % photos.length);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, photos.length]);

  return (
    <>
      <section id="top" className="relative min-h-[80vh] overflow-hidden bg-black text-white">
        {current ? (
          <Image
            src={current.url}
            alt={current.caption || address}
            fill
            priority
            sizes="100vw"
            className="object-cover"
            unoptimized={current.url.startsWith("data:") || current.url.startsWith("http://")}
          />
        ) : null}
        <div className="absolute inset-0 bg-black/25" />
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <h1 className="text-3xl font-semibold uppercase tracking-wider !text-white drop-shadow md:text-6xl">
            {street}
          </h1>
          {locality ? (
            <p className="mt-2 text-xl font-semibold uppercase tracking-wider text-white drop-shadow md:text-4xl">
              {locality}
            </p>
          ) : null}
        </div>
        <a
          href="#images"
          className="absolute bottom-8 left-1/2 -translate-x-1/2 text-white hover:opacity-75"
          aria-label="Scroll to images"
        >
          <svg className="h-8 w-8" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none">
            <circle cx="12" cy="12" r="10" />
            <polyline points="8 12 12 16 16 12" />
            <line x1="12" y1="8" x2="12" y2="16" />
          </svg>
        </a>
      </section>

      <section id="images" className="bg-white py-16">
        <div className="mx-auto max-w-5xl px-4 md:px-8">
          <h2 className="mb-8 text-center text-4xl font-black !text-black">Images</h2>
        </div>
        {photos.length === 0 ? (
          <p className="px-4 text-center text-neutral-600">Photos will appear here when they are uploaded.</p>
        ) : (
          <div className="grid gap-3 px-3 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo, index) => (
              <button
                key={photo.id}
                type="button"
                className="relative aspect-[4/3] overflow-hidden bg-neutral-100"
                onClick={() => {
                  setActive(index);
                  setOpen(true);
                }}
              >
                <Image
                  src={photo.url}
                  alt={photo.caption || address}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                  unoptimized={photo.url.startsWith("data:") || photo.url.startsWith("http://")}
                />
              </button>
            ))}
          </div>
        )}
      </section>

      {open && current ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Photo lightbox"
        >
          <button
            type="button"
            className="absolute right-4 top-4 z-10 rounded-md bg-white/15 px-3 py-2 text-sm font-semibold text-white"
            onClick={() => setOpen(false)}
          >
            Close
          </button>
          {photos.length > 1 ? (
            <button
              type="button"
              className="absolute left-3 z-10 rounded-md bg-white/15 px-3 py-2 text-sm font-semibold text-white"
              onClick={() => setActive((index) => (index - 1 + photos.length) % photos.length)}
            >
              Prev
            </button>
          ) : null}
          <div className="pointer-events-none relative h-[78vh] w-full max-w-5xl">
            <Image
              src={current.url}
              alt={current.caption || address}
              fill
              sizes="100vw"
              className="object-contain"
              unoptimized={current.url.startsWith("data:") || current.url.startsWith("http://")}
            />
          </div>
          {photos.length > 1 ? (
            <button
              type="button"
              className="absolute right-3 z-10 rounded-md bg-white/15 px-3 py-2 text-sm font-semibold text-white"
              onClick={() => setActive((index) => (index + 1) % photos.length)}
            >
              Next
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
