"use client";

import { useMemo, useState } from "react";
import { saveEmailTemplate } from "@/lib/email-actions";
import {
  EMAIL_BLOCK_TYPES,
  EMAIL_MERGE_TAGS,
  EMAIL_TEMPLATE_CATEGORIES,
  emptyBlock,
  type EmailBlock,
  type EmailBlockType,
  type EmailPropertyOption,
  type EmailTemplate,
} from "@/lib/email-marketing";
import { formatCurrency } from "@/lib/utils";
import { TemplatePreview } from "@/components/email/template-preview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const BLOCK_LABELS: Record<EmailBlockType, string> = {
  heading: "Heading",
  text: "Text",
  image: "Image",
  button: "Button",
  property: "Property listing card",
};

export function TemplateEditor({
  template,
  properties,
  showCategory = false,
}: {
  template: EmailTemplate;
  properties: EmailPropertyOption[];
  showCategory?: boolean;
}) {
  const [name, setName] = useState(template.name);
  const [category, setCategory] = useState(template.category ?? "Just Listed");
  const [subject, setSubject] = useState(template.subject);
  const [blocks, setBlocks] = useState<EmailBlock[]>(template.blocks);
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const previewBlocks = useMemo(() => blocks, [blocks]);

  function updateBlock(id: string, patch: Partial<EmailBlock>) {
    setBlocks((current) =>
      current.map((block) => (block.id === id ? ({ ...block, ...patch } as EmailBlock) : block)),
    );
  }

  function moveBlock(id: string, direction: -1 | 1) {
    setBlocks((current) => {
      const index = current.findIndex((block) => block.id === id);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return current;
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(nextIndex, 0, item);
      return next;
    });
  }

  async function onSave() {
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      await saveEmailTemplate({
        id: template.id,
        name,
        subject,
        blocks,
        category: showCategory ? category : undefined,
      });
      setMessage("Template saved.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the template.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="grid gap-5">
        <div className="grid gap-3 md:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-semibold">
            Template name
            <Input value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold">
            Subject
            <Input
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="Hi {{first_name}}, a new listing"
            />
          </label>
          {showCategory ? (
            <label className="grid gap-1.5 text-sm font-semibold md:col-span-2">
              Category
              <Select
                value={category}
                onChange={(event) => setCategory(event.target.value as typeof category)}
              >
                {EMAIL_TEMPLATE_CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </label>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          {EMAIL_MERGE_TAGS.map((item) => (
            <span
              key={item.tag}
              className="rounded-full bg-[#f4f4f4] px-3 py-1 text-xs font-semibold text-foreground"
            >
              {item.tag}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {EMAIL_BLOCK_TYPES.map((type) => (
            <Button
              key={type}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setBlocks((current) => [...current, emptyBlock(type)])}
            >
              Add {BLOCK_LABELS[type]}
            </Button>
          ))}
        </div>

        <div className="grid gap-3">
          {blocks.map((block, index) => (
            <article key={block.id} className="grid gap-3 rounded-xl border border-border bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-primary">{BLOCK_LABELS[block.type]}</p>
                <div className="flex gap-1">
                  <Button type="button" variant="ghost" size="sm" onClick={() => moveBlock(block.id, -1)} disabled={index === 0}>
                    Up
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => moveBlock(block.id, 1)}
                    disabled={index === blocks.length - 1}
                  >
                    Down
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setBlocks((current) => current.filter((item) => item.id !== block.id))}
                  >
                    Remove
                  </Button>
                </div>
              </div>
              {block.type === "heading" ? (
                <Input value={block.text} onChange={(event) => updateBlock(block.id, { text: event.target.value })} />
              ) : null}
              {block.type === "text" ? (
                <Textarea value={block.text} onChange={(event) => updateBlock(block.id, { text: event.target.value })} />
              ) : null}
              {block.type === "image" ? (
                <div className="grid gap-2">
                  <Input
                    value={block.url}
                    onChange={(event) => updateBlock(block.id, { url: event.target.value })}
                    placeholder="https://"
                  />
                  <Input
                    value={block.alt}
                    onChange={(event) => updateBlock(block.id, { alt: event.target.value })}
                    placeholder="Alt text"
                  />
                </div>
              ) : null}
              {block.type === "button" ? (
                <div className="grid gap-2 md:grid-cols-2">
                  <Input
                    value={block.label}
                    onChange={(event) => updateBlock(block.id, { label: event.target.value })}
                    placeholder="Button label"
                  />
                  <Input
                    value={block.url}
                    onChange={(event) => updateBlock(block.id, { url: event.target.value })}
                    placeholder="https://"
                  />
                </div>
              ) : null}
              {block.type === "property" ? (
                <div className="grid gap-2">
                  <Select
                    value={block.propertyId ?? ""}
                    onChange={(event) => {
                      const property = properties.find((item) => item.id === event.target.value);
                      if (!property) {
                        updateBlock(block.id, {
                          propertyId: null,
                          address: "{{address}}",
                          price: "{{price}}",
                          imageUrl: "",
                          beds: "",
                          baths: "",
                        });
                        return;
                      }
                      updateBlock(block.id, {
                        propertyId: property.id,
                        address: property.address,
                        price: formatCurrency(property.price),
                        imageUrl: property.imageUrl ?? "",
                        beds: property.beds != null ? String(property.beds) : "",
                        baths: property.baths != null ? String(property.baths) : "",
                      });
                    }}
                  >
                    <option value="">Use merge tags</option>
                    {properties.map((property) => (
                      <option key={property.id} value={property.id}>
                        {property.address}
                      </option>
                    ))}
                  </Select>
                  <Input
                    value={block.address}
                    onChange={(event) => updateBlock(block.id, { address: event.target.value })}
                    placeholder="{{address}}"
                  />
                  <Input
                    value={block.price}
                    onChange={(event) => updateBlock(block.id, { price: event.target.value })}
                    placeholder="{{price}}"
                  />
                  <Input
                    value={block.imageUrl}
                    onChange={(event) => updateBlock(block.id, { imageUrl: event.target.value })}
                    placeholder="Photo URL"
                  />
                </div>
              ) : null}
            </article>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={onSave} disabled={pending}>
            {pending ? "Saving…" : "Save template"}
          </Button>
          {message ? <p className="text-sm font-semibold text-primary">{message}</p> : null}
          {error ? <p className="text-sm">{error}</p> : null}
        </div>
      </div>

      <div className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-foreground">Preview</p>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={viewport === "desktop" ? "default" : "outline"}
              onClick={() => setViewport("desktop")}
            >
              Desktop
            </Button>
            <Button
              type="button"
              size="sm"
              variant={viewport === "mobile" ? "default" : "outline"}
              onClick={() => setViewport("mobile")}
            >
              Mobile
            </Button>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Merge tags preview as Alex, with the first listing address and price when available.
        </p>
        <TemplatePreview
          subject={subject}
          blocks={previewBlocks}
          properties={properties}
          viewport={viewport}
        />
      </div>
    </div>
  );
}
