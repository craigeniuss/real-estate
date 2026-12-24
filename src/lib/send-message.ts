type OutboundEmail = {
  to: string;
  subject: string;
  text: string;
};

type OutboundSms = {
  to: string;
  text: string;
};

export type SendResult = {
  sent: boolean;
  status: "sent" | "needs_provider" | "failed" | "skipped";
  reason: string | null;
};

export function emailProviderConfigured() {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.LEAD_NOTIFICATION_FROM?.trim());
}

export function smsProviderConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID?.trim() &&
      process.env.TWILIO_AUTH_TOKEN?.trim() &&
      process.env.TWILIO_FROM_NUMBER?.trim(),
  );
}

export function emailProviderMissingReason() {
  return "Email sending needs an email provider. Set RESEND_API_KEY and LEAD_NOTIFICATION_FROM.";
}

export function smsProviderMissingReason() {
  return "Text sending needs a text provider. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER.";
}

export async function sendAutomationEmail(message: OutboundEmail): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.LEAD_NOTIFICATION_FROM?.trim();
  if (!apiKey || !from) {
    return { sent: false, status: "needs_provider", reason: emailProviderMissingReason() };
  }
  if (!message.to.trim()) {
    return { sent: false, status: "skipped", reason: "This contact has no email address." };
  }

  try {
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
        text: message.text,
      }),
    });
    if (!response.ok) {
      return { sent: false, status: "failed", reason: "The email provider rejected the message." };
    }
    return { sent: true, status: "sent", reason: null };
  } catch {
    return { sent: false, status: "failed", reason: "The email provider could not be reached." };
  }
}

export async function sendAutomationSms(message: OutboundSms): Promise<SendResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = process.env.TWILIO_FROM_NUMBER?.trim();
  if (!sid || !token || !from) {
    return { sent: false, status: "needs_provider", reason: smsProviderMissingReason() };
  }
  if (!message.to.trim()) {
    return { sent: false, status: "skipped", reason: "This contact has no phone number." };
  }

  try {
    const body = new URLSearchParams({
      To: message.to,
      From: from,
      Body: message.text,
    });
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });
    if (!response.ok) {
      return { sent: false, status: "failed", reason: "The text provider rejected the message." };
    }
    return { sent: true, status: "sent", reason: null };
  } catch {
    return { sent: false, status: "failed", reason: "The text provider could not be reached." };
  }
}
