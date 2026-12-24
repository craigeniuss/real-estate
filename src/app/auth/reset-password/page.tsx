import Link from "next/link";
import { ResetPasswordForm } from "@/components/reset-password-form";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  const configured = isSupabaseConfigured();
  let signedIn = false;

  if (configured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    signedIn = Boolean(user);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <p className="font-serif text-3xl text-primary">Investable</p>
      <Card className="mt-6">
        <CardContent className="grid gap-4 pt-5">
          <div>
            <h1 className="text-2xl font-semibold">Set a new password</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {signedIn
                ? "Choose a new password, then sign in with it."
                : "Open the reset link from your email to choose a new password."}
            </p>
          </div>
          {!configured ? (
            <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              Supabase credentials are not set. A password cannot be updated
              until NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
              are added and Email auth is enabled.
            </p>
          ) : null}
          {configured && signedIn ? (
            <ResetPasswordForm />
          ) : (
            <div className="grid gap-3">
              {configured ? (
                <p className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-950">
                  This reset link is invalid or has expired. Request a new one
                  from the sign-in page.
                </p>
              ) : null}
              <Button asChild variant="outline">
                <Link href="/login">Back to sign in</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
