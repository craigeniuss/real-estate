import { redirect } from "next/navigation";
import { withSearchParams } from "@/lib/email-redirect";

export default async function EmailListDetailRedirectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  redirect(withSearchParams(`/marketing/lists/${id}`, await searchParams));
}
