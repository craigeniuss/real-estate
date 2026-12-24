import Link from "next/link";
import { createEmailTemplate, deleteEmailTemplate, duplicateEmailTemplate } from "@/lib/email-actions";
import { getEmailWorkspace } from "@/lib/email-data";
import { EmailSetupNotice } from "@/components/email/email-setup-notice";
import { EmptyState } from "@/components/empty-state";
import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default async function EmailTemplatesPage() {
  const workspace = await getEmailWorkspace();
  if (!workspace.ready) return <EmailSetupNotice />;

  return (
    <div className="grid gap-8">
      <div>
        <h2 className="font-serif text-2xl text-primary">Templates</h2>
        <p className="text-sm text-muted-foreground">
          Build listing emails with headings, text, images, buttons, and property cards.
        </p>
      </div>

      <form action={createEmailTemplate} className="grid gap-3 rounded-xl border border-border bg-white p-5 md:grid-cols-[1fr_1fr_auto]">
        <Field label="Template name" htmlFor="template-name">
          <Input id="template-name" name="name" required maxLength={120} placeholder="Just listed" />
        </Field>
        <Field label="Subject" htmlFor="template-subject">
          <Input id="template-subject" name="subject" placeholder="Hi {{first_name}}, a new listing" />
        </Field>
        <div className="flex items-end">
          <Button type="submit">Create template</Button>
        </div>
      </form>

      {workspace.templates.length === 0 ? (
        <EmptyState title="No templates yet" detail="Create a template to open the block editor." />
      ) : (
        <div className="grid gap-3">
          {workspace.templates.map((template) => (
            <article key={template.id} className="flex flex-col gap-3 rounded-xl border border-border bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Link href={`/email/templates/${template.id}`} className="font-semibold text-primary hover:underline">
                  {template.name}
                </Link>
                <p className="text-sm text-muted-foreground">{template.subject || "No subject yet"}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/email/templates/${template.id}`}>Edit</Link>
                </Button>
                <form action={duplicateEmailTemplate}>
                  <input type="hidden" name="id" value={template.id} />
                  <Button type="submit" variant="outline" size="sm">
                    Duplicate
                  </Button>
                </form>
                <form action={deleteEmailTemplate}>
                  <input type="hidden" name="id" value={template.id} />
                  <Button type="submit" variant="ghost" size="sm">
                    Delete
                  </Button>
                </form>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
