import { createCampaignFromForm } from "@/lib/marketing-actions";
import type { EmailList, EmailPropertyOption, EmailTag, EmailTemplate } from "@/lib/email-marketing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function CampaignForm({
  templates,
  lists,
  tags,
  properties,
  origin,
}: {
  templates: EmailTemplate[];
  lists: EmailList[];
  tags: EmailTag[];
  properties: EmailPropertyOption[];
  origin: string;
}) {
  return (
    <form action={createCampaignFromForm} className="grid gap-5">
      <input type="hidden" name="origin" value={origin} />
      <label className="grid gap-1 text-sm font-semibold">
        Campaign name
        <Input name="name" placeholder="Spring SOI update" />
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        Template
        <Select name="template_id" required defaultValue={templates[0]?.id ?? ""}>
          {templates.map((template) => (
            <option key={template.id} value={template.id}>
              {template.name}
              {template.category ? ` · ${template.category}` : ""}
            </option>
          ))}
        </Select>
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        Listing for merge tags
        <Select name="property_id" defaultValue="">
          <option value="">No listing selected</option>
          {properties.map((property) => (
            <option key={property.id} value={property.id}>
              {property.address}
            </option>
          ))}
        </Select>
      </label>

      <fieldset className="grid gap-2">
        <legend className="text-sm font-semibold">Email lists</legend>
        <p className="text-sm text-muted-foreground">
          Campaigns send to the Email lists already managed in Email. SOI and Past Clients are kept
          in sync from CRM contacts.
        </p>
        {lists.length === 0 ? (
          <p className="text-sm text-muted-foreground">Create a list in Email, or sync SOI and Past Clients.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {lists.map((list) => (
              <label key={list.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="list_ids" value={list.id} aria-label={list.name} />
                {list.name} · {list.subscriber_count}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <fieldset className="grid gap-2">
        <legend className="text-sm font-semibold">Email tags</legend>
        {tags.length === 0 ? (
          <p className="text-sm text-muted-foreground">Add tags on Email subscribers, then select them here.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {tags.map((tag) => (
              <label key={tag.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="tag_ids" value={tag.id} aria-label={tag.name} />
                {tag.name}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <label className="grid gap-1 text-sm font-semibold">
        Schedule time
        <Input type="datetime-local" name="scheduled_at" />
      </label>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="intent" value="send">
          Send now
        </Button>
        <Button type="submit" name="intent" value="schedule" variant="outline">
          Schedule
        </Button>
        <Button type="submit" name="intent" value="draft" variant="outline">
          Save draft
        </Button>
      </div>
    </form>
  );
}
