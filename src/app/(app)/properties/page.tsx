import Link from "next/link";
import { PROPERTY_STAGES, STAGE_LABELS } from "@/lib/constants";
import { listProperties } from "@/lib/data";
import type { Property } from "@/lib/types";
import {
  cn,
  formatCurrency,
  formatDate,
  upcomingPropertyDeadlines,
} from "@/lib/utils";
import { EmptyState } from "@/components/empty-state";
import { PropertyPhotoDropzone } from "@/components/property-photo-dropzone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";

function stageIndex(stage: Property["stage"]) {
  return PROPERTY_STAGES.indexOf(stage);
}

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string; sort?: string; archived?: string }>;
}) {
  const params = await searchParams;
  const showArchived = params.archived === "1";
  const properties = await listProperties({ archived: showArchived });
  const stageFilter = PROPERTY_STAGES.includes(params.stage as Property["stage"])
    ? params.stage
    : "";
  const sort = params.sort === "stage-desc" ? "stage-desc" : params.sort === "stage" ? "stage" : "updated";

  const filtered = properties
    .filter((property) => !stageFilter || property.stage === stageFilter)
    .slice()
    .sort((a, b) => {
      if (sort === "stage" || sort === "stage-desc") {
        const delta = stageIndex(a.stage) - stageIndex(b.stage);
        if (delta !== 0) return sort === "stage" ? delta : -delta;
      }
      return b.updated_at.localeCompare(a.updated_at);
    });

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-primary">Properties</h1>
          <p className="text-muted-foreground">Stages, deadlines, photos, and public pages.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href={showArchived ? "/properties" : "/properties?archived=1"}>
              {showArchived ? "Active properties" : "Archived properties"}
            </Link>
          </Button>
          <Button asChild>
            <Link href="/properties/new">Add property</Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload property photos</CardTitle>
          <p className="text-sm text-muted-foreground">
            Drag and drop images onto a property. Uploads use the existing property photo storage.
          </p>
        </CardHeader>
        <CardContent>
          <PropertyPhotoDropzone
            properties={filtered.map((property) => ({
              id: property.id,
              address: property.address,
            }))}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Filter and sort</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <Select name="stage" defaultValue={stageFilter} aria-label="Filter by stage">
              <option value="">All stages</option>
              {PROPERTY_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {STAGE_LABELS[stage]}
                </option>
              ))}
            </Select>
            <Select name="sort" defaultValue={sort} aria-label="Sort properties">
              <option value="updated">Recently updated</option>
              <option value="stage">Stage, pipeline order</option>
              <option value="stage-desc">Stage, reverse order</option>
            </Select>
            <Button type="submit" variant="outline">
              Apply
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-3">
        {filtered.map((property) => {
          const deadlines = upcomingPropertyDeadlines(property);
          const overdue = deadlines.some((deadline) => deadline.overdue);
          return (
            <Link
              key={property.id}
              href={`/properties/${property.id}`}
              className={cn(
                "rounded-xl border p-4 hover:bg-muted",
                deadlines.length === 0 && "border-border bg-card",
                deadlines.length > 0 && !overdue && "border-foreground bg-muted",
                overdue && "border-foreground bg-foreground/10",
              )}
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
                  {property.archived_at ? (
                    <Badge className="border-border bg-muted text-foreground">Archived</Badge>
                  ) : null}
                  {property.public_visible ? (
                    <Badge className="border-primary bg-primary text-primary-foreground">
                      Public
                    </Badge>
                  ) : null}
                  {deadlines.length > 0 ? (
                    <Badge
                      className={
                        overdue
                          ? "border-foreground bg-foreground text-background"
                          : "border-foreground bg-muted text-foreground"
                      }
                    >
                      {overdue ? "Deadline overdue" : "Deadline soon"}
                    </Badge>
                  ) : null}
                </div>
              </div>
              {deadlines.length > 0 ? (
                <p className="mt-2 text-sm font-semibold text-foreground">
                  {deadlines
                    .map(
                      (deadline) =>
                        `${deadline.label} ${formatDate(deadline.date)}${deadline.overdue ? " · overdue" : ""}`,
                    )
                    .join(" · ")}
                </p>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  Settlement {formatDate(property.settlement_deadline)} · Due diligence{" "}
                  {formatDate(property.due_diligence_deadline)}
                </p>
              )}
            </Link>
          );
        })}
        {filtered.length === 0 ? (
          <EmptyState
            title={properties.length === 0 ? (showArchived ? "No archived properties" : "No properties yet") : "No properties match"}
            detail={properties.length === 0 ? "Add a property, or restore one from the archive." : "Try a different stage filter."}
          />
        ) : null}
      </div>
    </div>
  );
}
