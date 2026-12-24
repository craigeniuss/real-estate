"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { PropertyPhoto } from "@/lib/types";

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

  if (!current) {
    return <div className="min-h-[52vh] bg-primary" />;
  }

  return (
    <section className="bg-foreground">
      <button
        type="button"
        className="relative block min-h-[58vh] w-full md:min-h-[72vh]"
        onClick={() => setOpen(true)}
        aria-label="Open photo gallery"
      >
        <Image
          src={current.url}
          alt={current.caption || address}
          fill
          priority
          sizes="100vw"
          className="object-cover"
          unoptimized={current.url.startsWith("data:") || current.url.startsWith("http://")}
        />
        <span className="absolute bottom-4 right-4 rounded-full bg-foreground/80 px-3 py-1 text-sm font-semibold text-background">
          {active + 1} / {photos.length}
        </span>
      </button>

      {photos.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto px-3 py-3">
          {photos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setActive(index)}
              className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-md ${
                index === active ? "ring-2 ring-background" : "opacity-80"
              }`}
              aria-label={photo.caption || `Photo ${index + 1}`}
            >
              <Image
                src={photo.url}
                alt=""
                fill
                sizes="96px"
                className="object-cover"
                unoptimized={photo.url.startsWith("data:") || photo.url.startsWith("http://")}
              />
            </button>
          ))}
        </div>
      ) : null}

      {photos.length > 1 ? (
        <div className="mx-auto grid max-w-6xl gap-3 px-4 pb-6 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo, index) => (
            <button
              key={`grid-${photo.id}`}
              type="button"
              className="relative aspect-[4/3] overflow-hidden rounded-xl"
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
      ) : null}

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Photo lightbox"
        >
          <button
            type="button"
            className="absolute right-4 top-4 z-10 rounded-md bg-foreground/80 px-3 py-2 text-sm font-semibold text-background"
            onClick={() => setOpen(false)}
          >
            Close
          </button>
          <button
            type="button"
            className="absolute left-3 z-10 rounded-md bg-foreground/80 px-3 py-2 text-sm font-semibold text-background"
            onClick={() => setActive((index) => (index - 1 + photos.length) % photos.length)}
          >
            Prev
          </button>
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
          <button
            type="button"
            className="absolute right-3 z-10 rounded-md bg-foreground/80 px-3 py-2 text-sm font-semibold text-background"
            onClick={() => setActive((index) => (index + 1) % photos.length)}
          >
            Next
          </button>
          {current.caption ? (
            <p className="absolute bottom-5 text-sm text-background">{current.caption}</p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
