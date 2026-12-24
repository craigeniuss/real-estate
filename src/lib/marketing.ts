import { isValidEmail, normalizeEmail } from "@/lib/email";
import {
  applyMergeTags,
  defaultMergeContext,
  isMissingRelation,
  normalizeBlocks,
  type EmailBlock,
  type EmailPropertyOption,
  type EmailSubscriber,
  type EmailTemplate,
  type EmailTemplateCategory,
} from "@/lib/email-marketing";
import { formatCurrency } from "@/lib/utils";

export {
  EMAIL_TEMPLATE_CATEGORIES as MARKETING_CATEGORIES,
  type EmailTemplateCategory as MarketingCategory,
} from "@/lib/email-marketing";

export const MARKETING_CAMPAIGN_STATUSES = [
  "draft",
  "scheduled",
  "queued",
  "sending",
  "sent",
  "partial",
  "failed",
] as const;
export type MarketingCampaignStatus = (typeof MARKETING_CAMPAIGN_STATUSES)[number];

export const MARKETING_SETUP_MESSAGE =
  "Marketing needs the new marketing campaign tables. Run the SQL from this change, then refresh.";

export const MARKETING_EMAIL_SETUP_MESSAGE =
  "Marketing uses the Email lists, subscribers, tags, and templates. Run the Email SQL, then the Marketing SQL, then refresh.";

export const MARKETING_PROVIDER_MESSAGE =
  "Sending needs an email provider. Set RESEND_API_KEY and LEAD_NOTIFICATION_FROM in the host environment. Campaigns can still be saved and scheduled.";

export const MARKETING_LIST_SOI = "SOI";
export const MARKETING_LIST_PAST_CLIENTS = "Past Clients";

export type MarketingAudience = {
  listIds: string[];
  tagIds: string[];
};

export type MarketingCampaign = {
  id: string;
  user_id: string;
  name: string;
  template_id: string | null;
  property_id: string | null;
  subject: string;
  blocks: EmailBlock[];
  status: MarketingCampaignStatus;
  audience: MarketingAudience;
  scheduled_at: string | null;
  sent_at: string | null;
  recipient_count: number;
  sent_count: number;
  skipped_count: number;
  last_error: string | null;
  created_at: string;
  updated_at: string;
};

export function isMissingMarketingRelation(error: { code?: string; message?: string } | null) {
  return isMissingRelation(error);
}

export function isMarketingCategory(value: string): value is EmailTemplateCategory {
  return (
    value === "Just Listed" ||
    value === "Just Sold" ||
    value === "Market Update" ||
    value === "Past Client Check-in" ||
    value === "Buyer Alert" ||
    value === "Recruiting"
  );
}

export function starterSubject(category: EmailTemplateCategory) {
  if (category === "Just Listed") return "Just listed: {{address}}";
  if (category === "Just Sold") return "Just sold: {{address}}";
  if (category === "Market Update") return "Your latest market update";
  if (category === "Past Client Check-in") return "Checking in, {{first_name}}";
  if (category === "Buyer Alert") return "New listing at {{address}}";
  return "A note from INVESTable";
}

export function starterTemplateBlocks(category: EmailTemplateCategory): EmailBlock[] {
  const heading =
    category === "Just Listed"
      ? "Just listed: {{address}}"
      : category === "Just Sold"
        ? "Just sold: {{address}}"
        : category === "Market Update"
          ? "Your market update"
          : category === "Past Client Check-in"
            ? "Checking in, {{first_name}}"
            : category === "Buyer Alert"
              ? "A home that matches your search"
              : "Join the INVESTable team";
  const text =
    category === "Just Listed"
      ? "Hi {{first_name}}, {{address}} is now on the market at {{price}}. It has {{beds}} beds and {{baths}} baths."
      : category === "Just Sold"
        ? "Hi {{first_name}}, {{address}} just closed at {{price}}. Reply if you want a neighborhood value update."
        : category === "Market Update"
          ? "Hi {{first_name}}, here is a short look at recent activity near {{address}}."
          : category === "Past Client Check-in"
            ? "Hi {{first_name}}, I hope the home is treating you well. I am here if you need a referral or a market snapshot."
            : category === "Buyer Alert"
              ? "Hi {{first_name}}, {{address}} is available at {{price}} with {{beds}} beds and {{baths}} baths."
              : "Hi {{first_name}}, we are growing the INVESTable team. If you know an agent who wants a better CRM, I would love an introduction.";
  const blocks: EmailBlock[] = [
    { id: crypto.randomUUID(), type: "heading", text: heading },
    { id: crypto.randomUUID(), type: "text", text },
  ];
  if (category === "Just Listed" || category === "Just Sold" || category === "Buyer Alert") {
    blocks.push({
      id: crypto.randomUUID(),
      type: "property",
      propertyId: null,
      address: "{{address}}",
      price: "{{price}}",
      imageUrl: "",
      beds: "{{beds}}",
      baths: "{{baths}}",
    });
    blocks.push({
      id: crypto.randomUUID(),
      type: "button",
      label: category === "Just Sold" ? "See similar homes" : "View listing",
      url: "https://",
    });
  }
  return blocks;
}

export function normalizeAudience(value: unknown): MarketingAudience {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const listIds = Array.isArray(raw.listIds)
    ? raw.listIds.filter((item): item is string => typeof item === "string")
    : [];
  const tagIds = Array.isArray(raw.tagIds)
    ? raw.tagIds.filter((item): item is string => typeof item === "string")
    : [];
  return { listIds, tagIds };
}

export function audienceIsEmpty(audience: MarketingAudience) {
  return audience.listIds.length === 0 && audience.tagIds.length === 0;
}

export function subscriberEmail(subscriber: Pick<EmailSubscriber, "email" | "status">) {
  if (subscriber.status !== "subscribed") return null;
  const email = normalizeEmail(subscriber.email);
  return isValidEmail(email) ? email : null;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderCampaignEmail(options: {
  subject: string;
  blocks: EmailBlock[];
  subscriberName: string;
  property?: EmailPropertyOption | null;
  origin?: string;
}) {
  const context = defaultMergeContext(options.property, options.subscriberName);
  const subject = applyMergeTags(options.subject, context);
  const parts: string[] = [];
  const textParts: string[] = [];

  for (const raw of normalizeBlocks(options.blocks)) {
    if (raw.type === "heading") {
      const text = applyMergeTags(raw.text, context);
      parts.push(
        `<h1 style="margin:0 0 16px;font-family:Georgia,serif;font-size:26px;color:#0054a0;">${escapeHtml(text)}</h1>`,
      );
      textParts.push(text);
      continue;
    }
    if (raw.type === "text") {
      const text = applyMergeTags(raw.text, context);
      parts.push(
        `<p style="margin:0 0 16px;font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1e1e1e;">${escapeHtml(text).replaceAll("\n", "<br />")}</p>`,
      );
      textParts.push(text);
      continue;
    }
    if (raw.type === "image") {
      const url = applyMergeTags(raw.url, context);
      if (!url) continue;
      parts.push(
        `<p style="margin:0 0 16px;"><img src="${escapeHtml(url)}" alt="${escapeHtml(raw.alt)}" style="max-width:100%;height:auto;border-radius:8px;" /></p>`,
      );
      textParts.push(raw.alt);
      continue;
    }
    if (raw.type === "button") {
      const label = applyMergeTags(raw.label, context);
      const href = applyMergeTags(raw.url, context);
      parts.push(
        `<p style="margin:0 0 16px;"><a href="${escapeHtml(href)}" style="display:inline-block;background:#0054a0;color:#dadada;text-decoration:none;padding:10px 16px;border-radius:6px;font-family:Arial,sans-serif;font-weight:700;">${escapeHtml(label)}</a></p>`,
      );
      textParts.push(`${label}: ${href}`);
      continue;
    }
    const property = options.property;
    const address = property?.address || applyMergeTags(raw.address, context);
    const price = property ? formatCurrency(property.price) : applyMergeTags(raw.price, context);
    const beds = property?.beds != null ? String(property.beds) : applyMergeTags(raw.beds, context);
    const baths = property?.baths != null ? String(property.baths) : applyMergeTags(raw.baths, context);
    const imageUrl = raw.imageUrl || property?.imageUrl || "";
    parts.push(`
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;border:1px solid #c5c5c5;border-radius:10px;overflow:hidden;">
        ${
          imageUrl
            ? `<tr><td><img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(address)}" style="display:block;width:100%;height:auto;" /></td></tr>`
            : ""
        }
        <tr>
          <td style="padding:16px;font-family:Arial,sans-serif;color:#1e1e1e;">
            <p style="margin:0 0 8px;font-size:18px;font-weight:700;color:#0054a0;">${escapeHtml(address)}</p>
            <p style="margin:0 0 8px;font-size:16px;">${escapeHtml(price)}</p>
            <p style="margin:0;font-size:14px;">${escapeHtml(beds)} beds · ${escapeHtml(baths)} baths</p>
          </td>
        </tr>
      </table>
    `);
    textParts.push(`${address} · ${price} · ${beds} beds · ${baths} baths`);
  }

  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#dadada;">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;padding:24px;border-radius:12px;">
      ${parts.join("\n")}
    </div>
  </body></html>`;

  return { subject, html, text: textParts.join("\n\n") };
}

export function formatCampaignStatus(status: MarketingCampaignStatus) {
  if (status === "queued") return "Saved, needs provider";
  if (status === "scheduled") return "Scheduled";
  if (status === "sent") return "Sent";
  if (status === "partial") return "Partially sent";
  if (status === "failed") return "Failed";
  if (status === "sending") return "Sending";
  return "Draft";
}

export type { EmailTemplate };
