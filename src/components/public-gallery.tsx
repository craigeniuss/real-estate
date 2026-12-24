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

  return (
    <>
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
