"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ActivityIcon, BuildingIcon, GaugeIcon, MailIcon, PackageIcon, SettingsIcon, TagsIcon, TicketPercentIcon, UsersIcon, WheatIcon, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Item = { href: string; label: string; icon: LucideIcon; admin?: boolean };
const items: Item[] = [
  { href: "/admin", label: "Overview", icon: GaugeIcon },
  { href: "/admin/orders", label: "Orders", icon: PackageIcon },
  { href: "/admin/products", label: "Products", icon: WheatIcon },
  { href: "/admin/categories", label: "Categories", icon: TagsIcon },
  { href: "/admin/properties", label: "Property", icon: BuildingIcon },
  { href: "/admin/messages", label: "Messages", icon: MailIcon },
  { href: "/admin/coupons", label: "Discount codes", icon: TicketPercentIcon, admin: true },
  { href: "/admin/users", label: "People", icon: UsersIcon, admin: true },
  { href: "/admin/settings", label: "Settings", icon: SettingsIcon, admin: true },
  { href: "/admin/activity", label: "Activity log", icon: ActivityIcon, admin: true },
];

/** Hiding a link is only tidiness. Every page and action checks the role itself. */
export function ConsoleNav({ isAdmin, badges = {} }: { isAdmin: boolean; badges?: Record<string, number> }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin">
      {/* Phones: a scrolling row of tabs. Larger screens: a sidebar list. */}
      <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {items.filter((i) => isAdmin || !i.admin).map((i) => {
          const active = i.href === "/admin" ? pathname === i.href : pathname === i.href || pathname.startsWith(`${i.href}/`);
          return (
            <li key={i.href} className="shrink-0">
              <Link href={i.href} aria-current={active ? "page" : undefined} className={cn("flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] font-medium", active ? "bg-ink text-white" : "text-foreground/75 hover:bg-secondary hover:text-foreground")}>
                <i.icon className="size-4" />
                <span className="whitespace-nowrap">{i.label}</span>
                {badges[i.href] ? <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-gold px-1.5 text-xs font-bold text-ink">{badges[i.href]}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
