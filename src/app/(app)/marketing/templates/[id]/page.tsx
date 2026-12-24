import Link from "next/link";
import { notFound } from "next/navigation";
import { TemplateEditor } from "@/components/email/template-editor";
import { MarketingSetupNotice } from "@/components/marketing/marketing-setup-notice";
import { getEmailTemplate, getEmailWorkspace, listEmailPropertyOptions } from "@/lib/email-data";

export default async function MarketingTemplateEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [workspace, template, properties] = await Promise.all([
    getEmailWorkspace(),
    getEmailTemplate(id),
    listEmailPropertyOptions(),
  ]);
  if (!workspace.ready) return <MarketingSetupNotice emailReady={false} />;
  if (!template) notFound();

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-sm">
          <Link href="/marketing/templates" className="text-primary hover:underline">
            Templates
          </Link>
        </p>
        <h2 className="font-serif text-2xl text-primary">{template.name}</h2>
        <p className="text-sm text-muted-foreground">
          Edit blocks, then preview on desktop and mobile. This template is the same record used in Email.
        </p>
      </div>
      <TemplateEditor template={template} properties={properties} showCategory />
    </div>
  );
}
