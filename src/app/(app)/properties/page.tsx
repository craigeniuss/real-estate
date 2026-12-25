import Link from "next/link";
import { PROPERTY_STAGES, STAGE_LABELS } from "@/lib/constants";
import { listBoardCustomColumns, listPhotoSummaries, listProperties } from "@/lib/data";
import type { Property } from "@/lib/types";
import { PropertiesBoard } from "@/components/properties-board";
import { PropertyPhotoDropzone } from "@/components/property-photo-dropzone";
import { TransactionOverview } from "@/components/transaction-overview";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string; archived?: string }>;
}) {
  const params = await searchParams;
  const showArchived = params.archived === "1";
  const [properties, photos, customColumns] = await Promise.all([
    listProperties({ archived: showArchived }),
    listPhotoSummaries(),
    listBoardCustomColumns("properties"),
  ]);
  const stageFilter = PROPERTY_STAGES.includes(params.stage as Property["stage"])
    ? params.stage
    : "";
  const filtered = properties.filter((property) => !stageFilter || property.stage === stageFilter);

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-primary">Properties</h1>
          <p className="text-muted-foreground">
            Deals, stages, listing facts, photos, and public pages.
          </p>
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

      <TransactionOverview />

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#d0d4e4] bg-white px-3 py-2">
        <span className="rounded-md bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground">
          Main table
        </span>
        <form className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          {showArchived ? <input type="hidden" name="archived" value="1" /> : null}
          <Select name="stage" defaultValue={stageFilter} className="h-9" aria-label="Filter by stage">
            <option value="">All stages</option>
            {PROPERTY_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {STAGE_LABELS[stage]}
              </option>
            ))}
          </Select>
          <Button type="submit" variant="outline" size="sm">
            Filter
          </Button>
        </form>
      </div>

      <PropertiesBoard
        properties={filtered}
        photos={photos}
        hideEmptyGroups={Boolean(stageFilter)}
        customColumns={customColumns.columns}
        customValues={customColumns.values}
        customFileUrls={customColumns.fileUrls}
        customColumnsReady={customColumns.ready}
        customColumnTypesReady={customColumns.typesReady}
      />

      <div className="rounded-lg border border-[#d0d4e4] bg-white p-4">
        <p className="mb-2 text-sm font-semibold text-[#323338]">Upload property photos</p>
        <p className="mb-3 text-sm text-[#676879]">
          Drag and drop images onto a property. Uploads use the existing property photo storage.
        </p>
        <PropertyPhotoDropzone
          properties={filtered.map((property) => ({
            id: property.id,
            address: property.address,
          }))}
        />
      </div>
    </div>
  );
}
