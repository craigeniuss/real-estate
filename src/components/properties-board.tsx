"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { createBoardColumn, createPropertyOnBoard, updateBoardColumnValue, updatePropertyField } from "@/lib/actions";
import {
  PUBLIC_LISTING_COLORS,
  propertyStageColor,
  type PhotoSummary,
} from "@/lib/board";
import { PROPERTY_STAGES, STAGE_LABELS } from "@/lib/constants";
import type { BoardCustomColumn, Property, PropertyStage } from "@/lib/types";
import { formatCurrency, formatDate, upcomingPropertyDeadlines } from "@/lib/utils";
import {
  AddColumnHeader,
  AddItemRow,
  BoardCell,
  GroupHeaderRow,
  StatusCell,
  TextCell,
} from "@/components/board/inline-editors";
import { CustomColumnCell } from "@/components/board/custom-column-cell";

const COLUMNS = [
  { key: "address", label: "Property", width: "board-item-col" },
  { key: "stage", label: "Stage", width: "w-[9.5rem]" },
  { key: "price", label: "Price", width: "w-[7.5rem]" },
  { key: "beds", label: "Beds", width: "w-[5rem]" },
  { key: "baths", label: "Baths", width: "w-[5rem]" },
  { key: "sqft", label: "Sq ft", width: "w-[5.5rem]" },
  { key: "type", label: "Type", width: "w-[8rem]" },
  { key: "public", label: "Public listing", width: "w-[8.5rem]" },
  { key: "photos", label: "Photos", width: "w-[8.5rem]" },
  { key: "settlement", label: "Settlement", width: "w-[8.5rem]" },
  { key: "diligence", label: "Due diligence", width: "w-[8.5rem]" },
] as const;

export function PropertiesBoard({
  properties,
  photos,
  hideEmptyGroups = false,
  customColumns = [],
  customValues = {},
  customFileUrls = {},
  customColumnsReady = true,
  customColumnTypesReady = true,
}: {
  properties: Property[];
  photos: Record<string, PhotoSummary>;
  hideEmptyGroups?: boolean;
  customColumns?: BoardCustomColumn[];
  customValues?: Record<string, Record<string, string>>;
  customFileUrls?: Record<string, Record<string, string>>;
  customColumnsReady?: boolean;
  customColumnTypesReady?: boolean;
}) {
  const router = useRouter();
  const tableColumns = COLUMNS.length + customColumns.length + 1;
  const sections = useMemo(() => {
    return PROPERTY_STAGES.map((stage) => ({
      id: stage,
      name: STAGE_LABELS[stage],
      color: propertyStageColor(stage),
      items: properties.filter((property) => property.stage === stage),
    })).filter((section) => !hideEmptyGroups || section.items.length > 0);
  }, [properties, hideEmptyGroups]);

  async function save(id: string, field: Parameters<typeof updatePropertyField>[1], value: string) {
    await updatePropertyField(id, field, value);
    router.refresh();
  }

  return (
    <div data-board className="overflow-hidden rounded-lg border border-[#d0d4e4] bg-[#f6f7fb]">
      {!customColumnsReady ? (
        <p className="border-b border-[#d0d4e4] bg-white px-3 py-2 text-sm text-[#676879]">
          Extra columns need the new board column tables. Run the SQL from this change, then refresh.
        </p>
      ) : null}
      {customColumnsReady && !customColumnTypesReady ? (
        <p className="border-b border-[#d0d4e4] bg-white px-3 py-2 text-sm text-[#676879]">
          Column types need the new board column SQL. Existing text columns still work. Run the SQL
          from this change, then refresh.
        </p>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-max min-w-full table-fixed border-collapse text-left">
          <colgroup>
            {COLUMNS.map((column) => (
              <col key={column.key} className={column.width} />
            ))}
            {customColumns.map((column) => (
              <col key={column.id} className="w-[10rem]" />
            ))}
            <col className="w-[10rem]" />
          </colgroup>
          <thead>
            <tr className="bg-[#f6f7fb] text-xs font-semibold uppercase tracking-wide text-[#676879]">
              {COLUMNS.map((column, index) => (
                <th
                  key={column.key}
                  className={`h-9 border-b border-r border-[#e6e9ef] px-2 font-semibold ${column.width} ${
                    index === 0 ? "board-item-col sticky left-0 z-20 bg-[#f6f7fb] shadow-[1px_0_0_#e6e9ef]" : ""
                  }`}
                >
                  {column.label}
                </th>
              ))}
              {customColumns.map((column) => (
                <th
                  key={column.id}
                  className="h-9 w-[10rem] border-b border-r border-[#e6e9ef] px-2 font-semibold"
                >
                  {column.name}
                </th>
              ))}
              <AddColumnHeader
                ready={customColumnsReady}
                typesReady={customColumnTypesReady}
                onAdd={async (name, type) => {
                  await createBoardColumn("properties", name, type);
                  router.refresh();
                }}
              />
            </tr>
          </thead>
          <tbody>
            {sections.map((section) => (
              <PropertyGroup
                key={section.id}
                section={section}
                photos={photos}
                customColumns={customColumns}
                customValues={customValues}
                customFileUrls={customFileUrls}
                tableColumns={tableColumns}
                onSave={save}
                onCustomSave={async (propertyId, columnId, value) => {
                  await updateBoardColumnValue("properties", columnId, propertyId, value);
                  router.refresh();
                }}
                onAdd={async (address) => {
                  await createPropertyOnBoard({ address, stage: section.id });
                  router.refresh();
                }}
              />
            ))}
          </tbody>
        </table>
      </div>
      {properties.length === 0 && hideEmptyGroups ? (
        <p className="px-4 py-6 text-sm text-[#676879]">No properties match this board filter.</p>
      ) : null}
    </div>
  );
}

function PropertyGroup({
  section,
  photos,
  customColumns,
  customValues,
  customFileUrls,
  tableColumns,
  onSave,
  onCustomSave,
  onAdd,
}: {
  section: { id: PropertyStage; name: string; color: string; items: Property[] };
  photos: Record<string, PhotoSummary>;
  customColumns: BoardCustomColumn[];
  customValues: Record<string, Record<string, string>>;
  customFileUrls: Record<string, Record<string, string>>;
  tableColumns: number;
  onSave: (id: string, field: Parameters<typeof updatePropertyField>[1], value: string) => Promise<void>;
  onCustomSave: (propertyId: string, columnId: string, value: string) => Promise<void>;
  onAdd: (address: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(section.items.length > 0);

  return (
    <>
      <GroupHeaderRow
        colSpan={tableColumns}
        color={section.color}
        open={open}
        name={section.name}
        count={section.items.length}
        onToggle={() => setOpen((value) => !value)}
      />
      {open
        ? section.items.map((property) => {
            const summary = photos[property.id] ?? { count: 0, heroUrl: null };
            const deadlines = upcomingPropertyDeadlines(property);
            const overdue = deadlines.some((deadline) => deadline.overdue);
            const rowValues = customValues[property.id] ?? {};
            return (
              <tr key={property.id} className="group hover:bg-[#f5f6f8]">
                <BoardCell sticky className="group-hover:bg-[#f5f6f8]">
                  <div
                    className="flex h-11 items-center"
                    style={{ boxShadow: `inset 6px 0 0 ${section.color}` }}
                  >
                    <div className="min-w-0 flex-1 pl-1">
                      <TextCell
                        value={property.address}
                        label={`Address for ${property.address}`}
                        onSave={(value) => onSave(property.id, "address", value)}
                      />
                    </div>
                    <Link
                      href={`/properties/${property.id}`}
                      className="mr-2 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#676879] hover:bg-[#e6e9ef] hover:text-[#323338]"
                      aria-label={`Open ${property.address}`}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </div>
                </BoardCell>
                <BoardCell>
                  <StatusCell
                    value={property.stage}
                    label={`Stage for ${property.address}`}
                    options={PROPERTY_STAGES.map((stage) => ({
                      value: stage,
                      label: STAGE_LABELS[stage],
                      color: propertyStageColor(stage),
                    }))}
                    onSave={(value) => onSave(property.id, "stage", value)}
                  />
                </BoardCell>
                <BoardCell>
                  <TextCell
                    value={property.price == null ? "" : String(property.price)}
                    label={`Price for ${property.address}`}
                    type="number"
                    display={property.price == null ? undefined : formatCurrency(property.price)}
                    onSave={(value) => onSave(property.id, "price", value)}
                  />
                </BoardCell>
                <BoardCell>
                  <TextCell
                    value={property.beds == null ? "" : String(property.beds)}
                    label={`Beds for ${property.address}`}
                    type="number"
                    onSave={(value) => onSave(property.id, "beds", value)}
                  />
                </BoardCell>
                <BoardCell>
                  <TextCell
                    value={property.baths == null ? "" : String(property.baths)}
                    label={`Baths for ${property.address}`}
                    type="number"
                    onSave={(value) => onSave(property.id, "baths", value)}
                  />
                </BoardCell>
                <BoardCell>
                  <TextCell
                    value={property.square_feet == null ? "" : String(property.square_feet)}
                    label={`Square feet for ${property.address}`}
                    type="number"
                    onSave={(value) => onSave(property.id, "square_feet", value)}
                  />
                </BoardCell>
                <BoardCell>
                  <TextCell
                    value={property.property_type ?? ""}
                    label={`Property type for ${property.address}`}
                    onSave={(value) => onSave(property.id, "property_type", value)}
                  />
                </BoardCell>
                <BoardCell>
                  <StatusCell
                    value={property.public_visible ? "true" : "false"}
                    label={`Public listing for ${property.address}`}
                    options={[
                      { value: "true", label: "Public", color: PUBLIC_LISTING_COLORS.public },
                      { value: "false", label: "Private", color: PUBLIC_LISTING_COLORS.private },
                    ]}
                    onSave={(value) => onSave(property.id, "public_visible", value)}
                  />
                </BoardCell>
                <BoardCell>
                  <Link
                    href={`/properties/${property.id}`}
                    className="flex h-11 items-center gap-2 px-2 hover:bg-[#f5f6f8]"
                    aria-label={`Photos for ${property.address}`}
                  >
                    {summary.heroUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={summary.heroUrl}
                        alt=""
                        className="h-8 w-8 rounded object-cover"
                      />
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded bg-[#eceff8] text-[10px] text-[#676879]">
                        —
                      </span>
                    )}
                    <span className="text-sm text-[#323338]">
                      {summary.count} {summary.count === 1 ? "photo" : "photos"}
                      {overdue ? " · overdue" : ""}
                    </span>
                  </Link>
                </BoardCell>
                <BoardCell>
                  <TextCell
                    value={property.settlement_deadline ?? ""}
                    label={`Settlement for ${property.address}`}
                    type="date"
                    display={
                      property.settlement_deadline ? formatDate(property.settlement_deadline) : undefined
                    }
                    onSave={(value) => onSave(property.id, "settlement_deadline", value)}
                  />
                </BoardCell>
                <BoardCell>
                  <TextCell
                    value={property.due_diligence_deadline ?? ""}
                    label={`Due diligence for ${property.address}`}
                    type="date"
                    display={
                      property.due_diligence_deadline
                        ? formatDate(property.due_diligence_deadline)
                        : undefined
                    }
                    onSave={(value) => onSave(property.id, "due_diligence_deadline", value)}
                  />
                </BoardCell>
                {customColumns.map((column) => (
                  <BoardCell key={column.id} className="w-[10rem]">
                    <CustomColumnCell
                      type={column.type}
                      value={rowValues[column.id] ?? ""}
                      label={`${column.name} for ${property.address}`}
                      columnId={column.id}
                      rowId={property.id}
                      fileUrl={customFileUrls[property.id]?.[column.id]}
                      onSave={(value) => onCustomSave(property.id, column.id, value)}
                    />
                  </BoardCell>
                ))}
                <BoardCell className="bg-white" />
              </tr>
            );
          })
        : null}
      {open ? (
        <AddItemRow
          colSpan={tableColumns}
          placeholder="+ Add property"
          accent={section.color}
          onAdd={onAdd}
        />
      ) : null}
    </>
  );
}
