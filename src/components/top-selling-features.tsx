import { generateTopSellingFeatures, saveTopSellingFeatures } from "@/lib/listing-features";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/field";

export function TopSellingFeatures({
  propertyId,
  value,
  status,
}: {
  propertyId: string;
  value: string | null;
  status?: string;
}) {
  async function save(formData: FormData) {
    "use server";
    await saveTopSellingFeatures(propertyId, formData);
  }

  async function generate() {
    "use server";
    await generateTopSellingFeatures(propertyId);
  }

  return (
    <div className="grid gap-4">
      {status === "connect" ? (
        <p className="rounded-md border border-foreground bg-muted px-3 py-2 text-sm">
          Connect Grokbot in Settings before generating top selling features.
        </p>
      ) : null}
      {status === "missing-key" ? (
        <p className="rounded-md border border-foreground bg-muted px-3 py-2 text-sm">
          Grokbot is connected, but generation needs <code>XAI_API_KEY</code> or{" "}
          <code>OPENROUTER_API_KEY</code>. Neither key is set in this environment.
        </p>
      ) : null}
      {status === "generate-failed" ? (
        <p className="rounded-md border border-foreground bg-muted px-3 py-2 text-sm">
          Grokbot could not generate top selling features. The saved notes were left unchanged.
        </p>
      ) : null}
      <form action={save} className="grid gap-3">
        <Field label="Top selling features" htmlFor="top_selling_features">
          <Textarea
            id="top_selling_features"
            name="top_selling_features"
            defaultValue={value ?? ""}
            placeholder="Add the notes buyers should see first."
          />
        </Field>
        <div>
          <Button type="submit">Save top selling features</Button>
        </div>
      </form>
      <form action={generate}>
        <Button type="submit" variant="outline">
          Complete with Grokbot
        </Button>
      </form>
    </div>
  );
}
