import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getProfile } from "@/lib/data";
import { getSessionUser, isDemoSession } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const profile = await getProfile();
  const demo = await isDemoSession();

  return (
    <AppShell agentName={profile?.name || user.phone || "Agent"} demo={demo}>
      {children}
    </AppShell>
  );
}
