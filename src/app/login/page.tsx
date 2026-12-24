import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LoginForm } from "@/components/login-form";
import { Card, CardContent } from "@/components/ui/card";

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string | string[];
    reset?: string | string[];
  }>;
}) {
  const configured = isSupabaseConfigured();
  const params = await searchParams;
  const error = firstParam(params.error)?.trim() || null;
  const reset = firstParam(params.reset)?.trim() || null;
  const notice =
    reset === "updated" ? "Password updated. Sign in with your new password." : null;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <p className="font-serif text-3xl text-primary">Investable</p>
      <Card className="mt-6">
        <CardContent className="grid gap-4 pt-5">
          {!configured ? (
            <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              Supabase credentials are not set. The login screen still works for
              review, but you cannot sign in until NEXT_PUBLIC_SUPABASE_URL and
              NEXT_PUBLIC_SUPABASE_ANON_KEY are added and Email auth is enabled.
            </p>
          ) : null}
          <LoginForm
            configured={configured}
            initialError={error}
            initialNotice={notice}
          />
        </CardContent>
      </Card>
    </main>
  );
}
