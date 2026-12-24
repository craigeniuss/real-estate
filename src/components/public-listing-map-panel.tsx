"use client";

import dynamic from "next/dynamic";
import type { GeocodeResult } from "@/lib/geocode";

const PublicListingMap = dynamic(
  () => import("@/components/public-listing-map").then((mod) => mod.PublicListingMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-80 items-center justify-center bg-neutral-100 text-sm font-medium text-neutral-600 md:h-[32rem]">
        Loading map…
      </div>
    ),
  },
);

export function PublicListingMapPanel({
  address,
  location,
}: {
  address: string;
  location: GeocodeResult;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
      <PublicListingMap
        address={address}
        lat={location.lat}
        lng={location.lng}
        zoom={location.zoom}
        label={location.label}
        showMarker={location.precision === "address"}
      />
      <div className="flex flex-col gap-1 px-4 py-3 text-sm text-neutral-600 md:flex-row md:items-center md:justify-between">
        <p className="font-medium text-neutral-800">{address}</p>
        {location.precision === "area" ? (
          <p>Centered on the surrounding area for this address.</p>
        ) : (
          <p>Drag, zoom, and tap the pin for the listing location.</p>
        )}
      </div>
    </div>
  );
}
