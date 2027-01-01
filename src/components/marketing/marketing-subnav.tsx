"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  {
    href: "/marketing",
    label: "Campaigns",
    match: (path: string) => path === "/marketing" || path.startsWith("/marketing/campaigns"),
  },
  {
    href: "/marketing/lists",
    label: "Lists",
    match: (path: string) => path.startsWith("/marketing/lists"),
  },
  {
    href: "/marketing/subscribers",
    label: "Subscribers",
    match: (path: string) => path.startsWith("/marketing/subscribers"),
  },
  {
    href: "/marketing/templates",
    label: "Templates",
    match: (path: string) => path.startsWith("/marketing/templates"),
  },
];

export function MarketingSubnav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-wrap gap-2" aria-label="Marketing sections">
      {ITEMS.map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold",
              active ? "bg-primary text-primary-foreground" : "bg-[#f4f4f4] text-foreground hover:bg-[#ececec]",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
