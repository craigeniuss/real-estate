import { redirect } from "next/navigation";
import { withSearchParams } from "@/lib/email-redirect";

export default async function EmailSubscribersRedirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  redirect(withSearchParams("/marketing/subscribers", await searchParams));
}
