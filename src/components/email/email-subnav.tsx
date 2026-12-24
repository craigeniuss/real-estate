"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/email/lists", label: "Lists" },
  { href: "/email/subscribers", label: "Subscribers" },
  { href: "/email/templates", label: "Templates" },
];

export function EmailSubnav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-wrap gap-2" aria-label="Email sections">
      {TABS.map((tab) => {
        const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold",
              active ? "bg-primary text-primary-foreground" : "bg-[#f4f4f4] text-foreground hover:bg-[#ececec]",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
