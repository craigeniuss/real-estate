import Link from "next/link";
import { listContacts, listProperties } from "@/lib/data";
import { transactionsReady } from "@/lib/transaction-data";
import { TransactionCreateForm } from "@/components/transaction-create-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function NewTransactionPage({
  searchParams,
}: {
  searchParams: Promise<{ contact?: string; property?: string }>;
}) {
  const params = await searchParams;
  const [ready, contacts, properties] = await Promise.all([
    transactionsReady(),
    listContacts(),
    listProperties(),
  ]);

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-primary">New transaction</h1>
          <p className="text-muted-foreground">Start from a contact or a listing.</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/transactions">Back to transactions</Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Deal details</CardTitle>
        </CardHeader>
        <CardContent>
          {ready ? (
            <TransactionCreateForm
              contacts={contacts.map((contact) => ({ id: contact.id, name: contact.name }))}
              properties={properties.map((property) => ({
                id: property.id,
                address: property.address,
              }))}
              defaultContactId={params.contact}
              defaultPropertyId={params.property}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Transaction tables are not in this database yet. Run the SQL from this change, then
              refresh.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
