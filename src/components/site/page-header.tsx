import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Crumb = { href: string; label: string };

/** The top of an inside page: where you are, what the page is called, and one line on what it's for. */
export function PageHeader({ title, lead, crumbs = [], children, className }: { title: string; lead?: React.ReactNode; crumbs?: Crumb[]; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative isolate overflow-hidden border-b-4 border-gold bg-brand-deep text-white", className)}>
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(90%_160%_at_15%_20%,#0b7a2c_0%,#045a22_45%,#013511_100%)]" aria-hidden />
      <div className="mx-auto max-w-7xl px-4 pt-6 pb-9 sm:px-6 md:pt-8 md:pb-11">
        <Breadcrumbs items={[{ href: "/", label: "Home" }, ...crumbs]} current={title} tone="light" />
        <h1 className="mt-3 text-[2.6rem] leading-none font-extrabold uppercase italic sm:text-6xl">{title}</h1>
        {lead ? <p className="mt-3 max-w-2xl text-lg font-medium text-white/85">{lead}</p> : null}
        {children}
      </div>
    </div>
  );
}

export function Breadcrumbs({ items, current, tone = "dark" }: { items: Crumb[]; current?: string; tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <nav aria-label="Breadcrumb">
      <ol className={cn("flex flex-wrap items-center gap-1 text-sm", light ? "text-white/75" : "text-muted-foreground")}>
        {items.map((c) => (
          <li key={c.href} className="flex items-center gap-1">
            <Link href={c.href} className={cn("rounded-sm underline-offset-4 hover:underline", light ? "hover:text-white" : "hover:text-foreground")}>{c.label}</Link>
            <ChevronRightIcon className="size-3.5 opacity-60" aria-hidden />
          </li>
        ))}
        {current ? <li aria-current="page" className={cn("max-w-[24ch] truncate font-semibold", light ? "text-gold" : "text-foreground")}>{current}</li> : null}
      </ol>
    </nav>
  );
}
