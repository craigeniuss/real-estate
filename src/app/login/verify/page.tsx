import { redirect } from "next/navigation";
import { isValidEmail, normalizeEmail } from "@/lib/email";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { VerifyForm } from "@/components/verify-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawEmail = Array.isArray(params.email) ? params.email[0] : params.email;
  const email = normalizeEmail(rawEmail ?? "");
  if (!isValidEmail(email)) redirect("/login");

  const configured = isSupabaseConfigured();

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <p className="font-serif text-3xl text-primary">Northline</p>
      <h1 className="mt-2 text-2xl font-semibold">Verify your code</h1>
      <p className="mt-2 text-muted-foreground">
        Enter the one-time code from the email.
      </p>
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Email code</CardTitle>
        </CardHeader>
        <CardContent>
          <VerifyForm email={email} configured={configured} />
        </CardContent>
      </Card>
    </main>
  );
}
