"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  Building2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  Bell,
  Search,
  Workflow,
  X,
} from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { signOut } from "@/lib/auth-actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/automations", label: "Automations", icon: Workflow },
  { href: "/properties", label: "Properties", icon: Building2 },
  { href: "/transactions", label: "Transactions", icon: ClipboardList },
  { href: "/email", label: "Email", icon: Mail },
  { href: "/recruiting/pipeline", label: "Recruiting", icon: Briefcase },
  { href: "/marketing", label: "Marketing", icon: Megaphone },
  { href: "/settings", label: "Settings", icon: Settings },
];

const NAV_COLLAPSED_KEY = "investable-nav-collapsed";
const NAV_COLLAPSED_EVENT = "investable-nav-collapsed";

function subscribeNavCollapsed(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(NAV_COLLAPSED_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(NAV_COLLAPSED_EVENT, onStoreChange);
  };
}

function getNavCollapsed() {
  return window.localStorage.getItem(NAV_COLLAPSED_KEY) === "1";
}

function getNavCollapsedServer() {
  return false;
}

export function AppShell({
  children,
  agentName,
  unreadCount,
}: {
  children: React.ReactNode;
  agentName: string;
  unreadCount: number;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const collapsed = useSyncExternalStore(
    subscribeNavCollapsed,
    getNavCollapsed,
    getNavCollapsedServer,
  );

  function toggleCollapsed() {
    window.localStorage.setItem(NAV_COLLAPSED_KEY, collapsed ? "0" : "1");
    window.dispatchEvent(new Event(NAV_COLLAPSED_EVENT));
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-4 md:px-8">
          <Link href="/dashboard" className="font-serif text-xl text-primary">
            INVESTable
          </Link>
          <form action="/search" className="hidden min-w-0 flex-1 md:block">
            <input
              name="q"
              placeholder="Search contacts and properties"
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            />
          </form>
          <div className="flex items-center gap-2">
            <Link
              href="/search"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border md:hidden"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </Link>
            <Link
              href="/notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-border"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 ? (
                <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] font-semibold text-primary-foreground">
                  {unreadCount}
                </span>
              ) : null}
            </Link>
            <p className="hidden text-sm text-muted-foreground lg:block">{agentName}</p>
            <form action={signOut}>
              <Button type="submit" variant="outline" size="sm">
                <LogOut className="h-4 w-4" />
                Log out
              </Button>
            </form>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="md:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
        {open ? (
          <nav className="grid gap-1 border-t border-border px-3 py-3 md:hidden">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-semibold",
                  pathname.startsWith(item.href)
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground hover:bg-muted",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </header>

      <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-[1600px]">
        <aside
          className={cn(
            "sticky top-14 hidden h-[calc(100vh-3.5rem)] shrink-0 flex-col border-r border-border bg-card py-6 md:flex",
            collapsed ? "w-16 px-2" : "w-60 px-4",
          )}
        >
          <div className={cn("mb-4 flex", collapsed ? "justify-center" : "justify-end")}>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-expanded={!collapsed}
              aria-controls="app-sidebar-nav"
              aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
              onClick={toggleCollapsed}
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </Button>
          </div>
          <nav id="app-sidebar-nav" className="grid gap-1">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={cn(
                    "flex items-center rounded-md py-2 text-sm font-semibold",
                    collapsed ? "justify-center px-2" : "gap-2 px-3",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-muted",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className={collapsed ? "sr-only" : undefined}>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 pb-28 md:px-8 md:pb-8">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-9 border-t border-border bg-card md:hidden">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              className={cn(
                "flex flex-col items-center gap-1 px-0.5 py-2 text-center text-[10px] font-semibold leading-tight",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="max-w-full truncate px-0.5">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
