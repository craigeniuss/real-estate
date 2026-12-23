import { startDemoSession } from "@/lib/actions";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LoginForm } from "@/components/login-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function LoginPage() {
  const configured = isSupabaseConfigured();

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <p className="font-serif text-3xl text-primary">Northline</p>
      <h1 className="mt-2 text-2xl font-semibold">Sign in</h1>
      <p className="mt-2 text-muted-foreground">
        Use your mobile number. We will text a one-time code.
      </p>
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Phone login</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <LoginForm configured={configured} />
          {!configured ? (
            <div className="grid gap-3 rounded-md border border-border bg-muted p-3">
              <p className="text-sm text-foreground">
                Supabase credentials are not set, so live OTP is unavailable. You can
                still review the app with sample data.
              </p>
              <form action={startDemoSession}>
                <Button type="submit" variant="accent" className="w-full">
                  Open sample workspace
                </Button>
              </form>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </main>
  );
}
