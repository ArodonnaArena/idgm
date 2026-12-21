import Link from "next/link";
import { SearchIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** A search box plus a row of filter links that keep the search, for admin lists. */
export function Filters({ path, q, param, value, options, placeholder }: { path: string; q: string; param: string; value: string; options: readonly (readonly [string, string])[]; placeholder: string }) {
  const href = (v: string) => {
    const s = new URLSearchParams({ ...(q && { q }), ...(v && { [param]: v }) }).toString();
    return s ? `${path}?${s}` : path;
  };
  return (
    <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center">
      <form action={path} role="search" className="relative xl:w-72">
        {value ? <input type="hidden" name={param} value={value} /> : null}
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input key={q} name="q" type="search" defaultValue={q} placeholder={placeholder} aria-label={placeholder} className="h-10 pl-9" />
      </form>
      <div className="flex gap-2 overflow-x-auto pb-1 xl:pb-0">
        {options.map(([v, label]) => (
          <Link key={v} href={href(v)} aria-current={value === v ? "page" : undefined} className={cn("shrink-0 rounded-lg border px-3 py-1.5 text-sm font-medium", value === v ? "border-ink bg-ink text-white" : "hover:bg-muted")}>{label}</Link>
        ))}
      </div>
    </div>
  );
}

export function Pager({ path, params, page, total, size }: { path: string; params: Record<string, string>; page: number; total: number; size: number }) {
  const pages = Math.max(1, Math.ceil(total / size));
  const link = (p: number, label: string) => <Link href={`${path}?${new URLSearchParams({ ...params, page: String(p) })}`} className="font-medium text-primary hover:underline">{label}</Link>;
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
      <span>{total} in total</span>
      {pages > 1 ? <span className="flex gap-4">{page > 1 ? link(page - 1, "Previous") : null}<span>Page {page} of {pages}</span>{page < pages ? link(page + 1, "Next") : null}</span> : null}
    </div>
  );
}
export const pageOf = (v: unknown) => Math.min(10_000, Math.max(1, Number.parseInt(typeof v === "string" ? v : "1", 10) || 1));
export const textOf = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 100) : "");
