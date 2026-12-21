"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string };

/** Is this link the page you're on? Shop links differ only by category, so those compare it too. */
export function useIsHere() {
  const path = usePathname();
  const params = useSearchParams();
  return (href: string) => {
    const [p, q] = href.split("?");
    if (p === "/") return path === "/";
    if (q) return path === p && params.get("category") === new URLSearchParams(q).get("category");
    return path === p || path.startsWith(`${p}/`);
  };
}

const pill = "rounded-full px-3 py-2 text-[15px] font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** The main menu. The page you're on is a green pill, as on the reference design. */
export function NavLinks({ items }: { items: NavItem[] }) {
  const here = useIsHere();
  return (
    <nav aria-label="Main" className="hidden items-center gap-0.5 xl:flex">
      {items.map((i) => {
        const on = here(i.href);
        return (
          <Link key={i.href} href={i.href} aria-current={on ? "page" : undefined} className={cn(pill, on ? "bg-brand text-white shadow-sm" : "text-ink hover:bg-secondary hover:text-brand")}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** The same links with nothing marked, shown for the moment before the address is known. */
export function NavLinksFallback({ items }: { items: NavItem[] }) {
  return (
    <nav aria-label="Main" className="hidden items-center gap-0.5 xl:flex">
      {items.map((i) => <Link key={i.href} href={i.href} className={cn(pill, "text-ink hover:bg-secondary")}>{i.label}</Link>)}
    </nav>
  );
}
