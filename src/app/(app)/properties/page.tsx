import Link from "next/link";
import { PROPERTY_STAGES, STAGE_LABELS } from "@/lib/constants";
import { listProperties } from "@/lib/data";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string }>;
}) {
  const params = await searchParams;
  const properties = await listProperties();
  const filtered = params.stage
    ? properties.filter((property) => property.stage === params.stage)
    : properties;

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-primary">Properties</h1>
          <p className="text-muted-foreground">Stages, deadlines, photos, and public pages.</p>
        </div>
        <Button asChild>
          <Link href="/properties/new">Add property</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filter by stage</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="flex flex-col gap-3 sm:flex-row">
            <Select name="stage" defaultValue={params.stage ?? ""}>
              <option value="">All stages</option>
              {PROPERTY_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {STAGE_LABELS[stage]}
                </option>
              ))}
            </Select>
            <Button type="submit" variant="outline">
              Apply
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-3">
        {filtered.map((property) => (
          <Link
            key={property.id}
            href={`/properties/${property.id}`}
            className="rounded-xl border border-border bg-card p-4 hover:bg-muted"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-lg font-semibold">{property.address}</p>
                <p className="text-sm text-muted-foreground">
                  {formatCurrency(property.price)} · {property.beds ?? "—"} bd ·{" "}
                  {property.baths ?? "—"} ba · {property.square_feet ?? "—"} sq ft
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge className="border-border bg-muted text-foreground">
                  {STAGE_LABELS[property.stage]}
                </Badge>
                {property.public_visible ? (
                  <Badge className="border-emerald-300 bg-emerald-100 text-emerald-950">
                    Public
                  </Badge>
                ) : null}
              </div>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Settlement {formatDate(property.settlement_deadline)} · Due diligence{" "}
              {formatDate(property.due_diligence_deadline)}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
