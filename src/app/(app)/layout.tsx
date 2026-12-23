import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { countUnreadNotifications, getProfile } from "@/lib/data";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const [profile, unreadCount] = await Promise.all([getProfile(), countUnreadNotifications()]);

  return (
    <AppShell agentName={profile?.name || user.email || "Agent"} unreadCount={unreadCount}>
      {children}
    </AppShell>
  );
}
