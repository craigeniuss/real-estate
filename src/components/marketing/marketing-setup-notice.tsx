export function MarketingSetupNotice({ emailReady }: { emailReady: boolean }) {
  return (
    <p className="rounded-md border border-foreground bg-muted px-3 py-2 text-sm text-foreground">
      {emailReady
        ? "Marketing campaigns need the new marketing SQL. Run supabase/migrations/202612240014_marketing.sql, then refresh."
        : "Marketing uses Email lists, subscribers, tags, and templates. Run the Email SQL, then supabase/migrations/202612240014_marketing.sql, then refresh."}
    </p>
  );
}

export function MarketingProviderNotice({ configured }: { configured: boolean }) {
  if (configured) {
    return (
      <p className="rounded-md border border-primary bg-muted px-3 py-2 text-sm text-foreground">
        Email provider is configured. Send now will deliver through Resend.
      </p>
    );
  }
  return (
    <p className="break-words rounded-md border border-foreground bg-muted px-3 py-2 text-sm text-foreground">
      Sending needs an email provider. Set <code>RESEND_API_KEY</code> and{" "}
      <code>LEAD_NOTIFICATION_FROM</code>. Campaigns can still be saved and scheduled.
    </p>
  );
}
