import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LoginForm } from "@/components/login-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const configured = isSupabaseConfigured();
  const params = await searchParams;
  const error = firstParam(params.error)?.trim() || null;

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <p className="font-serif text-3xl text-primary">Investable</p>
      <h1 className="mt-2 text-2xl font-semibold">Sign in</h1>
      <p className="mt-2 text-muted-foreground">
        Email is the only way into the CRM. We will send a sign-in link.
      </p>
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Email login</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          {!configured ? (
            <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              Supabase credentials are not set. The login screen still works for
              review, but a sign-in link cannot be sent until NEXT_PUBLIC_SUPABASE_URL
              and NEXT_PUBLIC_SUPABASE_ANON_KEY are added and Email auth is enabled.
            </p>
          ) : null}
          <LoginForm configured={configured} initialError={error} />
        </CardContent>
      </Card>
    </main>
  );
}
