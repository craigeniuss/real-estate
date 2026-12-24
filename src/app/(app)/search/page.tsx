import Link from "next/link";
import { STAGE_LABELS } from "@/lib/constants";
import { searchWorkspace } from "@/lib/data";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const results = query ? await searchWorkspace(query) : { contacts: [], properties: [] };
  const total = results.contacts.length + results.properties.length;

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="font-serif text-3xl text-primary">Search</h1>
        <p className="text-muted-foreground">Find contacts and properties, including archived items.</p>
      </div>
      <Card>
        <CardContent className="p-4">
          <form className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <Input name="q" placeholder="Name, phone, email, or address" defaultValue={query} />
            <Button type="submit">Search</Button>
          </form>
        </CardContent>
      </Card>

      {!query ? (
        <EmptyState title="Search the workspace" detail="Enter a name, phone, email, or property address." />
      ) : null}

      {query && total === 0 ? (
        <EmptyState title="No matches" detail={`Nothing matched “${query}”.`} />
      ) : null}

      {results.contacts.length > 0 ? (
        <section className="grid gap-3">
          <h2 className="font-serif text-2xl text-primary">Contacts</h2>
          {results.contacts.map((contact) => (
            <Link
              key={contact.id}
              href={`/contacts/${contact.id}`}
              className="rounded-xl border border-border bg-card px-4 py-3 hover:bg-muted"
            >
              <p className="font-semibold">{contact.name}</p>
              <p className="text-sm text-muted-foreground">
                {contact.status}
                {contact.source ? ` · ${contact.source}` : ""}
                {contact.archived_at ? " · Archived" : ""}
                {contact.phone ? ` · ${contact.phone}` : ""}
              </p>
            </Link>
          ))}
        </section>
      ) : null}

      {results.properties.length > 0 ? (
        <section className="grid gap-3">
          <h2 className="font-serif text-2xl text-primary">Properties</h2>
          {results.properties.map((property) => (
            <Link
              key={property.id}
              href={`/properties/${property.id}`}
              className="rounded-xl border border-border bg-card px-4 py-3 hover:bg-muted"
            >
              <p className="font-semibold">{property.address}</p>
              <p className="text-sm text-muted-foreground">
                {STAGE_LABELS[property.stage]}
                {property.archived_at ? " · Archived" : ""}
              </p>
            </Link>
          ))}
        </section>
      ) : null}
    </div>
  );
}
