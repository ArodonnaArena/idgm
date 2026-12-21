import Link from "next/link";
import { Suspense } from "react";
import { ExternalLinkIcon } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { UserMenu, UserMenuSkeleton } from "@/components/site/user-menu";

/** Frame for the admin area. Pages check the role themselves. */
export function ConsoleShell({ nav, children }: { nav: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b bg-background print:hidden">
        <div className="flex h-16 items-center gap-4 px-4 sm:px-6">
          <Link href="/admin" className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Admin overview">
            <Logo />
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/" className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-[15px] font-medium hover:bg-muted sm:flex"><ExternalLinkIcon className="size-4" /> View the website</Link>
            <Suspense fallback={<UserMenuSkeleton />}><UserMenu /></Suspense>
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:gap-10">
        <aside className="lg:sticky lg:top-24 lg:h-fit lg:w-52 lg:shrink-0 print:hidden">
          <Suspense fallback={<NavSkeleton />}>{nav}</Suspense>
        </aside>
        <main id="main" className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}

function NavSkeleton() {
  return (
    <div className="flex gap-1 lg:flex-col" aria-hidden>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-9 w-28 shrink-0 animate-pulse rounded-lg bg-muted lg:w-full" />
      ))}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1 text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatTile({ label, value, hint, tone = "default" }: { label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: "default" | "alert" }) {
  return (
    <div className={tone === "alert" ? "h-full rounded-lg border border-gold bg-accent p-5" : "h-full rounded-lg border bg-card p-5"}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-2xl font-bold tabular-nums sm:text-3xl">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed bg-card px-6 py-12 text-center">
      <p className="font-semibold">{title}</p>
      {children ? <div className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{children}</div> : null}
    </div>
  );
}

export function ConsoleLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-6">
      <div className="h-9 w-64 animate-pulse rounded-lg bg-muted" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
