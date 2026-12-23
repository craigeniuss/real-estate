import { redirect } from "next/navigation";
import { isValidPhone, normalizePhone } from "@/lib/phone";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { VerifyForm } from "@/components/verify-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ phone?: string }>;
}) {
  const params = await searchParams;
  const phone = normalizePhone(params.phone ?? "");
  if (!isValidPhone(phone)) redirect("/login");

  const configured = isSupabaseConfigured();

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <p className="font-serif text-3xl text-primary">Northline</p>
      <h1 className="mt-2 text-2xl font-semibold">Verify your code</h1>
      <p className="mt-2 text-muted-foreground">
        Enter the one-time code from the text message.
      </p>
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>SMS code</CardTitle>
        </CardHeader>
        <CardContent>
          <VerifyForm phone={phone} configured={configured} />
        </CardContent>
      </Card>
    </main>
  );
}
