import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <p className="text-sm font-semibold tracking-[0.18em] text-primary">
        INVESTable
      </p>
      <h1 className="mt-3 font-serif text-4xl leading-tight text-primary md:text-5xl">
        The book of business, the pipeline, and the listing site.
      </h1>
      <p className="mt-4 max-w-xl text-lg text-muted-foreground">
        Track contacts, follow-ups, and transaction deadlines. Share a public property
        page when a listing is ready.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href="/login">Sign in with email</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/p/128-oak-street">View a sample listing</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/recruiting">Join the brokerage</Link>
        </Button>
      </div>
    </main>
  );
}
