type CampaignEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export function marketingEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.LEAD_NOTIFICATION_FROM?.trim());
}

export async function sendMarketingEmail(message: CampaignEmail) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.LEAD_NOTIFICATION_FROM?.trim();
  if (!apiKey || !from) {
    return { sent: false as const, reason: "Email provider is not configured." };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
  });

  if (!response.ok) {
    return { sent: false as const, reason: "The email provider rejected the campaign message." };
  }
  return { sent: true as const, reason: null };
}
