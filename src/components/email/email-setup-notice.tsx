export function EmailSetupNotice() {
  return (
    <div className="rounded-xl border border-dashed border-border bg-white px-5 py-8">
      <p className="font-semibold text-primary">Email tables are not in this database yet</p>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Run the SQL in <code>supabase/migrations/202612240011_email_lists.sql</code> on this
        Supabase project. After that, lists, subscribers, and templates will load here. This
        section manages outreach data only and does not send email.
      </p>
    </div>
  );
}
