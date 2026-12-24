import { headers } from "next/headers";
import { marketListingFromForm } from "@/lib/marketing-actions";
import { Button } from "@/components/ui/button";

export async function MarketListingButton({ propertyId }: { propertyId: string }) {
  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") || headerStore.get("host") || "localhost:3000";
  const proto = headerStore.get("x-forwarded-proto") || "http";
  const origin = `${proto}://${host}`;

  return (
    <form action={marketListingFromForm}>
      <input type="hidden" name="property_id" value={propertyId} />
      <input type="hidden" name="origin" value={origin} />
      <Button type="submit">Market this listing</Button>
    </form>
  );
}
