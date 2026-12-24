import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
      <h1 className="font-serif text-3xl text-primary">Page not found</h1>
      <p className="mt-2 text-muted-foreground">
        That listing may be private, or the link is no longer valid.
      </p>
      <Link href="/" className="mt-6 font-semibold text-primary">
        Back to INVESTable
      </Link>
    </main>
  );
}
