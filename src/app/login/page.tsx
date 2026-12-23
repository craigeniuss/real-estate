import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LoginForm } from "@/components/login-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function LoginPage() {
  const configured = isSupabaseConfigured();

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <p className="font-serif text-3xl text-primary">Northline</p>
      <h1 className="mt-2 text-2xl font-semibold">Sign in</h1>
      <p className="mt-2 text-muted-foreground">
        Phone number is the only way into the CRM. We will text a one-time code.
      </p>
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Phone login</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          {!configured ? (
            <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              Supabase credentials are not set. The login and verify screens still work
              for review, but a code cannot be sent until NEXT_PUBLIC_SUPABASE_URL and
              NEXT_PUBLIC_SUPABASE_ANON_KEY are added and Phone auth is enabled.
            </p>
          ) : null}
          <LoginForm configured={configured} />
        </CardContent>
      </Card>
    </main>
  );
}
