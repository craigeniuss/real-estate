"use client";

import { useState } from "react";
import { PROPERTY_STAGES, STAGE_LABELS } from "@/lib/constants";
import type { Property } from "@/lib/types";
import { slugify } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/field";

export function PropertyForm({
  action,
  property,
  submitLabel,
}: {
  action: (formData: FormData) => Promise<void>;
  property?: Property;
  submitLabel: string;
}) {
  const [address, setAddress] = useState(property?.address ?? "");
  const [slug, setSlug] = useState(property?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(property?.slug));

  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <Field label="Address" htmlFor="address">
          <Input
            id="address"
            name="address"
            required
            value={address}
            onChange={(event) => {
              const next = event.target.value;
              setAddress(next);
              if (!slugEdited) setSlug(slugify(next));
            }}
          />
        </Field>
      </div>
      <Field label="Public slug" htmlFor="slug">
        <Input
          id="slug"
          name="slug"
          placeholder="auto from address"
          value={slug}
          onChange={(event) => {
            setSlugEdited(true);
            setSlug(event.target.value);
          }}
        />
      </Field>
      <Field label="Stage" htmlFor="stage">
        <Select id="stage" name="stage" defaultValue={property?.stage ?? "hopeful"}>
          {PROPERTY_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {STAGE_LABELS[stage]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Price" htmlFor="price">
        <Input id="price" name="price" type="number" defaultValue={property?.price ?? ""} />
      </Field>
      <Field label="Beds" htmlFor="beds">
        <Input id="beds" name="beds" type="number" step="0.5" defaultValue={property?.beds ?? ""} />
      </Field>
      <Field label="Baths" htmlFor="baths">
        <Input id="baths" name="baths" type="number" step="0.5" defaultValue={property?.baths ?? ""} />
      </Field>
      <Field label="Square feet" htmlFor="square_feet">
        <Input
          id="square_feet"
          name="square_feet"
          type="number"
          defaultValue={property?.square_feet ?? ""}
        />
      </Field>
      <Field label="Property type" htmlFor="property_type">
        <Input
          id="property_type"
          name="property_type"
          placeholder="Single family, condo, townhome"
          defaultValue={property?.property_type ?? ""}
        />
      </Field>
      <Field label="Year built" htmlFor="year_built">
        <Input
          id="year_built"
          name="year_built"
          type="number"
          defaultValue={property?.year_built ?? ""}
        />
      </Field>
      <Field label="Lot size" htmlFor="lot_size">
        <Input
          id="lot_size"
          name="lot_size"
          placeholder="0.16 acre"
          defaultValue={property?.lot_size ?? ""}
        />
      </Field>
      <Field label="Garage spaces" htmlFor="garage_spaces">
        <Input
          id="garage_spaces"
          name="garage_spaces"
          type="number"
          step="0.5"
          defaultValue={property?.garage_spaces ?? ""}
        />
      </Field>
      <Field label="HOA fee" htmlFor="hoa_fee">
        <Input id="hoa_fee" name="hoa_fee" type="number" defaultValue={property?.hoa_fee ?? ""} />
      </Field>
      <Field label="ERTS / BBA expiration" htmlFor="erts_bba_expiration">
        <Input
          id="erts_bba_expiration"
          name="erts_bba_expiration"
          type="date"
          defaultValue={property?.erts_bba_expiration ?? ""}
        />
      </Field>
      <Field label="Seller disclosure deadline" htmlFor="seller_disclosure_deadline">
        <Input
          id="seller_disclosure_deadline"
          name="seller_disclosure_deadline"
          type="date"
          defaultValue={property?.seller_disclosure_deadline ?? ""}
        />
      </Field>
      <Field label="Due diligence deadline" htmlFor="due_diligence_deadline">
        <Input
          id="due_diligence_deadline"
          name="due_diligence_deadline"
          type="date"
          defaultValue={property?.due_diligence_deadline ?? ""}
        />
      </Field>
      <Field label="Finance deadline" htmlFor="finance_deadline">
        <Input
          id="finance_deadline"
          name="finance_deadline"
          type="date"
          defaultValue={property?.finance_deadline ?? ""}
        />
      </Field>
      <Field label="Appraisal deadline" htmlFor="appraisal_deadline">
        <Input
          id="appraisal_deadline"
          name="appraisal_deadline"
          type="date"
          defaultValue={property?.appraisal_deadline ?? ""}
        />
      </Field>
      <Field label="Settlement deadline" htmlFor="settlement_deadline">
        <Input
          id="settlement_deadline"
          name="settlement_deadline"
          type="date"
          defaultValue={property?.settlement_deadline ?? ""}
        />
      </Field>
      <Field label="Earnest money" htmlFor="earnest_money">
        <Input
          id="earnest_money"
          name="earnest_money"
          type="number"
          defaultValue={property?.earnest_money ?? ""}
        />
      </Field>
      <Field label="Commissions" htmlFor="commissions">
        <Input
          id="commissions"
          name="commissions"
          defaultValue={property?.commissions ?? ""}
        />
      </Field>
      <div className="md:col-span-2">
        <Field label="Video or virtual tour URL" htmlFor="tour_url">
          <Input
            id="tour_url"
            name="tour_url"
            type="url"
            placeholder="YouTube, Vimeo, or Matterport link"
            defaultValue={property?.tour_url ?? ""}
          />
        </Field>
      </div>
      <div className="md:col-span-2">
        <Field label="Top selling features" htmlFor="top_selling_features">
          <Textarea
            id="top_selling_features"
            name="top_selling_features"
            defaultValue={property?.top_selling_features ?? ""}
          />
        </Field>
      </div>
      <section className="grid gap-3 rounded-lg border border-border p-4 md:col-span-2">
        <div>
          <h3 className="text-base font-semibold text-foreground">Accessibility Features</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            One feature per line. Leave this blank to hide the public Accessibility Features
            section and the Fully Accessible Home badge.
          </p>
        </div>
        <Field label="Accessibility features" htmlFor="accessibility_features">
          <Textarea
            id="accessibility_features"
            name="accessibility_features"
            placeholder="One accessibility feature per line"
            defaultValue={property?.accessibility_features ?? ""}
          />
        </Field>
      </section>
      <section className="grid gap-3 rounded-lg border border-border p-4 md:col-span-2">
        <div>
          <h3 className="text-base font-semibold text-foreground">Nearby &amp; Community</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            One item per line. Use Title: description when you want both. Leave this blank to
            hide the public Nearby &amp; Community section.
          </p>
        </div>
        <Field label="Nearby and community" htmlFor="nearby_community">
          <Textarea
            id="nearby_community"
            name="nearby_community"
            placeholder="Title: description, one item per line"
            defaultValue={property?.nearby_community ?? ""}
          />
        </Field>
      </section>
      <div className="md:col-span-2">
        <Field label="Remarks" htmlFor="remarks">
          <Textarea id="remarks" name="remarks" defaultValue={property?.remarks ?? ""} />
        </Field>
      </div>
      <div className="md:col-span-2">
        <Field label="Notes" htmlFor="notes">
          <Textarea id="notes" name="notes" defaultValue={property?.notes ?? ""} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold md:col-span-2">
        <input
          type="checkbox"
          name="public_visible"
          defaultChecked={property?.public_visible ?? false}
          className="h-4 w-4"
        />
        Public visible — anyone with the link can open the public page
      </label>
      <div className="md:col-span-2">
        <Button type="submit">{submitLabel}</Button>
      </div>
    </form>
  );
}
