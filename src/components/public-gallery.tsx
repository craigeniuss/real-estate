"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ListingSectionHeading } from "@/components/listing-section-heading";
import { listingPhotoAlt } from "@/lib/listing-photo-alt";
import type { PropertyPhoto } from "@/lib/types";

function photoUnoptimized(url: string) {
  return url.startsWith("data:") || url.startsWith("http://");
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
  const [galleryReady, setGalleryReady] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const current = photos[active];
  const featuredAlt = current ? listingPhotoAlt(current, address, active) : address;

  function showPhoto(index: number) {
    setActive((index + photos.length) % photos.length);
  }

  function openLightbox(index: number) {
    setActive(index);
    setOpen(true);
  }

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setGalleryReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px", threshold: 0.01 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
      if (event.key === "ArrowRight") setActive((index) => (index + 1) % photos.length);
      if (event.key === "ArrowLeft") {
        setActive((index) => (index - 1 + photos.length) % photos.length);
      }
    }

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, photos.length]);

  return (
    <>
      <section id="images" ref={sectionRef} className="scroll-mt-16 bg-white py-14 md:py-16">
        <div className="mx-auto max-w-5xl px-4 md:px-8">
          <ListingSectionHeading eyebrow="Gallery" title="Images" />
        </div>
        <div className="mt-8">
          {photos.length === 0 || !current ? (
            <p className="px-4 text-center text-neutral-600">Photos will appear here when they are uploaded.</p>
          ) : (
            <div className="mx-auto grid max-w-6xl gap-3 px-3 md:px-6">
              <button
                type="button"
                className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100 md:aspect-[16/10]"
                onClick={() => openLightbox(active)}
                aria-label={`Open photo: ${featuredAlt}`}
              >
                {galleryReady ? (
                  <Image
                    src={current.url}
                    alt={featuredAlt}
                    fill
                    loading="lazy"
                    sizes="(min-width: 1152px) 1152px, 100vw"
                    className="object-cover"
                    unoptimized={photoUnoptimized(current.url)}
                  />
                ) : null}
              </button>
              {photos.length > 1 ? (
                <div className="flex gap-2 overflow-x-auto pb-1 md:grid md:grid-cols-4 md:overflow-visible lg:grid-cols-6">
                  {photos.map((photo, index) => {
                    const alt = listingPhotoAlt(photo, address, index);
                    const selected = index === active;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        className={`relative aspect-[4/3] w-24 shrink-0 overflow-hidden bg-neutral-100 md:w-auto ${
                          selected ? "ring-2 ring-primary ring-offset-2" : "opacity-80 hover:opacity-100"
                        }`}
                        onClick={() => openLightbox(index)}
                        aria-label={`Open photo: ${alt}`}
                        aria-pressed={selected}
                      >
                        {galleryReady ? (
                          <Image
                            src={photo.url}
                            alt={alt}
                            fill
                            loading="lazy"
                            sizes="(min-width: 768px) 16vw, 96px"
                            className="object-cover"
                            unoptimized={photoUnoptimized(photo.url)}
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          )}
        </div>
      </section>

      {open && current ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Photo lightbox"
          onTouchStart={(event) => {
            touchStartX.current = event.changedTouches[0]?.clientX ?? null;
          }}
          onTouchEnd={(event) => {
            const startX = touchStartX.current;
            const endX = event.changedTouches[0]?.clientX;
            touchStartX.current = null;
            if (startX == null || endX == null || photos.length < 2) return;
            const delta = endX - startX;
            if (Math.abs(delta) < 40) return;
            showPhoto(delta < 0 ? active + 1 : active - 1);
          }}
        >
          <button
            type="button"
            className="absolute right-4 top-4 z-10 min-h-11 rounded-md bg-white/15 px-4 py-2 text-sm font-semibold text-white"
            onClick={() => setOpen(false)}
          >
            Close
          </button>
          {photos.length > 1 ? (
            <button
              type="button"
              className="absolute left-3 z-10 min-h-11 rounded-md bg-white/15 px-4 py-2 text-sm font-semibold text-white"
              onClick={() => showPhoto(active - 1)}
            >
              Prev
            </button>
          ) : null}
          <div className="pointer-events-none relative h-[70vh] w-full max-w-5xl md:h-[78vh]">
            <Image
              src={current.url}
              alt={featuredAlt}
              fill
              sizes="(min-width: 1024px) 1024px, 100vw"
              className="object-contain"
              unoptimized={photoUnoptimized(current.url)}
            />
          </div>
          {photos.length > 1 ? (
            <button
              type="button"
              className="absolute right-3 z-10 min-h-11 rounded-md bg-white/15 px-4 py-2 text-sm font-semibold text-white"
              onClick={() => showPhoto(active + 1)}
            >
              Next
            </button>
          ) : null}
          <p className="absolute bottom-16 left-1/2 z-10 max-w-[90vw] -translate-x-1/2 text-center text-sm text-white md:bottom-6">
            {featuredAlt}
          </p>
        </div>
      ) : null}
    </>
  );
}
