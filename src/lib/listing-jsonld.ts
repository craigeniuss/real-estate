import type { Property, PropertyPhoto } from "@/lib/types";

function parsePostalAddress(address: string) {
  const parts = address.split(",").map((part) => part.trim()).filter(Boolean);
  const streetAddress = parts[0] || address;
  const addressLocality = parts[1] || "";
  const region = parts.slice(2).join(" ");
  const stateMatch = region.match(/\b([A-Z]{2})\b/);
  const zipMatch = region.match(/\b(\d{5}(?:-\d{4})?)\b/);
  return {
    "@type": "PostalAddress",
    streetAddress,
    addressLocality: addressLocality || undefined,
    addressRegion: stateMatch?.[1],
    postalCode: zipMatch?.[1],
    addressCountry: "US",
  };
}

function absoluteUrl(url: string, origin: string) {
  if (!url) return url;
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) return url;
  if (!origin) return url;
  return `${origin}${url.startsWith("/") ? url : `/${url}`}`;
}

function residenceType(propertyType: string | null) {
  const value = propertyType?.toLowerCase() ?? "";
  if (value.includes("condo") || value.includes("apartment")) return "Apartment";
  if (value.includes("town")) return "Townhouse";
  return "SingleFamilyResidence";
}

export function listingJsonLd({
  property,
  photos,
  origin,
}: {
  property: Property;
  photos: PropertyPhoto[];
  origin: string;
}) {
  const images = photos.map((photo) => absoluteUrl(photo.url, origin)).filter(Boolean);
  const pageUrl = origin ? `${origin}/p/${property.slug}` : `/p/${property.slug}`;
  const description = property.remarks?.trim() || property.notes?.trim() || property.address;

  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: property.address,
    url: pageUrl,
    description,
    image: images.length === 1 ? images[0] : images,
    datePosted: property.created_at,
    offers:
      property.price != null
        ? {
            "@type": "Offer",
            price: property.price,
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
            url: pageUrl,
          }
        : undefined,
    about: {
      "@type": residenceType(property.property_type),
      name: property.address,
      address: parsePostalAddress(property.address),
      numberOfBedrooms: property.beds ?? undefined,
      numberOfBathroomsTotal: property.baths ?? undefined,
      floorSize:
        property.square_feet != null
          ? {
              "@type": "QuantitativeValue",
              value: property.square_feet,
              unitCode: "FTK",
            }
          : undefined,
      image: images.length === 1 ? images[0] : images,
    },
  };
}

export function serializeJsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
