import Link from "next/link";
import { markNotificationsRead } from "@/lib/actions";
import { listNotifications } from "@/lib/data";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

export default async function NotificationsPage() {
  const notifications = await listNotifications();
  const unread = notifications.some((item) => !item.read_at);

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl text-primary">Notifications</h1>
          <p className="text-muted-foreground">Public listing inquiries saved in the CRM.</p>
        </div>
        {unread ? (
          <form action={markNotificationsRead}>
            <Button type="submit" variant="outline">
              Mark all read
            </Button>
          </form>
        ) : null}
      </div>
      {notifications.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          detail="A public lead form submission appears here when email is not configured."
        />
      ) : (
        <div className="grid gap-3">
          {notifications.map((item) => (
            <Link
              key={item.id}
              href={item.href || "/contacts"}
              className={`rounded-xl border px-4 py-3 ${
                item.read_at ? "border-border bg-card" : "border-amber-300 bg-amber-50"
              }`}
            >
              <p className="font-semibold">{item.title}</p>
              <p className="text-sm text-muted-foreground">{item.body}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {new Date(item.created_at).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
                {item.read_at ? "" : " · Unread"}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
