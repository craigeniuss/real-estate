import {
  applyMergeTags,
  defaultMergeContext,
  type EmailBlock,
  type EmailMergeContext,
  type EmailPropertyOption,
} from "@/lib/email-marketing";
import { formatCurrency } from "@/lib/utils";

function mergeForBlock(block: EmailBlock, properties: EmailPropertyOption[]): EmailMergeContext {
  if (block.type === "property" && block.propertyId) {
    const property = properties.find((item) => item.id === block.propertyId);
    if (property) return defaultMergeContext(property);
  }
  return defaultMergeContext(properties[0] ?? null);
}

export function TemplatePreview({
  subject,
  blocks,
  properties,
  viewport,
}: {
  subject: string;
  blocks: EmailBlock[];
  properties: EmailPropertyOption[];
  viewport: "desktop" | "mobile";
}) {
  const context = defaultMergeContext(properties[0] ?? null);
  return (
    <div className={viewport === "mobile" ? "mx-auto w-full max-w-[375px] min-w-0" : "w-full min-w-0"}>
      <div className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
        <div className="border-b border-border bg-[#f7f7f7] px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Subject</p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {applyMergeTags(subject || "Untitled template", context)}
          </p>
        </div>
        <div className="grid gap-5 px-5 py-6">
          {blocks.length === 0 ? (
            <p className="text-sm text-muted-foreground">Add a block to preview this template.</p>
          ) : (
            blocks.map((block) => {
              const merge = mergeForBlock(block, properties);
              if (block.type === "heading") {
                return (
                  <h2 key={block.id} className="font-sans text-2xl font-semibold text-primary">
                    {applyMergeTags(block.text, merge)}
                  </h2>
                );
              }
              if (block.type === "text") {
                return (
                  <p key={block.id} className="whitespace-pre-wrap text-sm leading-6 text-foreground">
                    {applyMergeTags(block.text, merge)}
                  </p>
                );
              }
              if (block.type === "image") {
                return block.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={block.id}
                    src={block.url}
                    alt={block.alt || "Email image"}
                    className="w-full rounded-lg object-cover"
                  />
                ) : (
                  <div
                    key={block.id}
                    className="rounded-lg border border-dashed border-border bg-[#f7f7f7] px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    Image URL needed
                  </div>
                );
              }
              if (block.type === "button") {
                return (
                  <div key={block.id}>
                    <span className="inline-flex rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                      {applyMergeTags(block.label, merge)}
                    </span>
                  </div>
                );
              }
              const property = properties.find((item) => item.id === block.propertyId);
              const imageUrl = block.imageUrl || property?.imageUrl || "";
              const address = applyMergeTags(block.address || property?.address || "{{address}}", merge);
              const price = applyMergeTags(
                block.price || (property ? formatCurrency(property.price) : "{{price}}"),
                merge,
              );
              const beds = applyMergeTags(
                block.beds || (property?.beds != null ? String(property.beds) : ""),
                merge,
              );
              const baths = applyMergeTags(
                block.baths || (property?.baths != null ? String(property.baths) : ""),
                merge,
              );
              return (
                <article key={block.id} className="overflow-hidden rounded-xl border border-border">
                  {imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imageUrl} alt={address} className="h-40 w-full object-cover" />
                  ) : (
                    <div className="flex h-40 items-center justify-center bg-[#f4f4f4] text-sm text-muted-foreground">
                      Listing photo
                    </div>
                  )}
                  <div className="grid gap-1 p-4">
                    <p className="font-semibold text-foreground">{address}</p>
                    <p className="text-primary">{price}</p>
                    {beds || baths ? (
                      <p className="text-sm text-muted-foreground">
                        {[beds ? `${beds} bd` : null, baths ? `${baths} ba` : null].filter(Boolean).join(" · ")}
                      </p>
                    ) : null}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
