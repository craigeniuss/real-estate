import Link from "next/link";
import {
  createMarketingTemplate,
  deleteMarketingTemplate,
  duplicateMarketingTemplate,
  ensureDefaultMarketingTemplates,
} from "@/lib/marketing-actions";
import { getEmailWorkspace } from "@/lib/email-data";
import { MARKETING_CATEGORIES } from "@/lib/marketing";
import { EmptyState } from "@/components/empty-state";
import { MarketingSetupNotice } from "@/components/marketing/marketing-setup-notice";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export default async function MarketingTemplatesPage() {
  await ensureDefaultMarketingTemplates();
  const workspace = await getEmailWorkspace();

  return (
    <div className="grid gap-6">
      {!workspace.ready ? <MarketingSetupNotice emailReady={false} /> : null}
      <Card>
        <CardHeader>
          <CardTitle>Create template</CardTitle>
          <p className="text-sm text-muted-foreground">
            Templates are stored with Email templates, so edits here also appear in Email.
          </p>
        </CardHeader>
        <CardContent>
          <form action={createMarketingTemplate} className="grid gap-3 md:grid-cols-[minmax(0,1fr)_14rem_auto]">
            <Input name="name" placeholder="Template name" required />
            <Select name="category" defaultValue="Just Listed">
              {MARKETING_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
            <Button type="submit">Create</Button>
          </form>
        </CardContent>
      </Card>

      {workspace.templates.length === 0 ? (
        <EmptyState title="No templates yet" detail="Starter categories appear after Email tables exist." />
      ) : (
        <div className="grid gap-3">
          {workspace.templates.map((template) => (
            <Card key={template.id}>
              <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <Link href={`/marketing/templates/${template.id}`} className="font-semibold text-primary">
                    {template.name}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {template.category ?? "Uncategorized"} · {template.subject || "No subject"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/marketing/templates/${template.id}`}>Edit</Link>
                  </Button>
                  <form action={duplicateMarketingTemplate}>
                    <input type="hidden" name="id" value={template.id} />
                    <Button type="submit" size="sm" variant="outline">
                      Duplicate
                    </Button>
                  </form>
                  <form action={deleteMarketingTemplate}>
                    <input type="hidden" name="id" value={template.id} />
                    <Button type="submit" size="sm" variant="outline">
                      Delete
                    </Button>
                  </form>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
