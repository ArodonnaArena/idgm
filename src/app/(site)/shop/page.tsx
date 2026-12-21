import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchIcon } from "lucide-react";
import { ProductGrid } from "@/components/shop/product-card";
import { AutoSubmitForm } from "@/components/site/auto-submit-form";
import { PageHeader } from "@/components/site/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { getCategories, getProducts, sorts, type ShopFilter } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Shop", description: "Farm produce and kitchenware, delivered across Nigeria or ready to collect." };

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <>
      <PageHeader title="Shop" lead="Farm produce and kitchenware, delivered across Nigeria or ready to collect." />
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        <Suspense fallback={<GridSkeleton />}><Results searchParams={searchParams} /></Suspense>
      </div>
    </>
  );
}

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");
const field = "h-11 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30";

async function Results({ searchParams }: { searchParams: PageProps<"/shop">["searchParams"] }) {
  const [sp, categories] = await Promise.all([searchParams, getCategories()]);
  const category = categories.find((c) => c.slug === one(sp.category));
  const sort = one(sp.sort);
  const f: ShopFilter = {
    q: one(sp.q).trim().slice(0, 80),
    category: category?.slug ?? "",
    sort: Object.hasOwn(sorts, sort) ? (sort as ShopFilter["sort"]) : "new",
    inStock: sp.stock === "1",
    page: Math.min(500, Math.max(1, Number.parseInt(one(sp.page), 10) || 1)),
  };
  const { items, total, pages } = await getProducts(f);
  const href = (change: Partial<ShopFilter>) => {
    const n = { ...f, page: 1, ...change };
    const q = new URLSearchParams({ ...(n.q && { q: n.q }), ...(n.category && { category: n.category }), ...(n.sort !== "new" && { sort: n.sort }), ...(n.inStock && { stock: "1" }), ...(n.page > 1 && { page: String(n.page) }) }).toString();
    return q ? `/shop?${q}` : "/shop";
  };
  const filtered = f.q || f.category || f.inStock;

  return (
    <>
      <nav aria-label="Categories" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {[{ slug: "", name: "Everything" }, ...categories].map((c) => (
          <Link key={c.slug} href={href({ category: c.slug })} aria-current={f.category === c.slug ? "page" : undefined} className={cn("inline-flex h-11 shrink-0 items-center gap-2 rounded-full border px-5 font-medium transition-colors", f.category === c.slug ? "border-ink bg-ink text-white" : "bg-background hover:border-foreground/30 hover:bg-muted")}>
            {c.name}
            {"_count" in c ? <span className={cn("text-sm tabular-nums", f.category === c.slug ? "text-white/70" : "text-muted-foreground")}>{c._count.products}</span> : null}
          </Link>
        ))}
      </nav>
      {category?.description ? <p className="mt-4 max-w-2xl text-muted-foreground">{category.description}</p> : null}
      <AutoSubmitForm action="/shop" key={JSON.stringify(f)} className="mt-4 mb-8 flex flex-wrap items-center gap-3 border-b pb-6" role="search">
        {f.category ? <input type="hidden" name="category" value={f.category} /> : null}
        <div className="relative min-w-52 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" type="search" defaultValue={f.q} autoFocus={sp.focus === "search"} aria-label="Search the shop" placeholder="Search rice, cutlery…" className={cn(field, "w-full pl-9")} />
        </div>
        <select name="sort" defaultValue={f.sort} aria-label="Sort by" className={field}>
          {Object.entries(sorts).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <label className="flex h-11 items-center gap-2 font-medium"><input type="checkbox" name="stock" value="1" defaultChecked={f.inStock} className="size-5 accent-primary" /> In stock only</label>
        <Button type="submit" size="lg" variant="outline">Show results</Button>
      </AutoSubmitForm>
      {items.length ? (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" role="status">{total} {total === 1 ? "product" : "products"}{f.q ? ` for “${f.q}”` : ""}</p>
            {filtered ? <Link href="/shop" className="text-sm font-medium text-primary underline-offset-4 hover:underline">Clear filters</Link> : null}
          </div>
          <ProductGrid items={items} />
          {pages > 1 ? (
            <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-4">
              {f.page > 1 ? <Link href={href({ page: f.page - 1 })} className={buttonVariants({ variant: "outline" })}>Previous</Link> : null}
              <span className="text-sm">Page {f.page} of {pages}</span>
              {f.page < pages ? <Link href={href({ page: f.page + 1 })} className={buttonVariants({ variant: "outline" })}>Next</Link> : null}
            </nav>
          ) : null}
        </>
      ) : (
        <div className="rounded-xl border border-dashed bg-muted/50 px-6 py-16 text-center">
          <p className="text-lg font-semibold">{filtered ? "Nothing matches that" : "We're stocking the shelves"}</p>
          <p className="mt-1 text-muted-foreground">{filtered ? "Try a different word or category." : "Ask us for what you need and we'll tell you when it's in."}</p>
          <Link href={filtered ? "/shop" : "/contact"} className={buttonVariants({ className: "mt-5" })}>{filtered ? "Show everything" : "Contact us"}</Link>
        </div>
      )}
    </>
  );
}

function GridSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading products" className="mt-4 grid grid-cols-2 gap-6 lg:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-square animate-pulse rounded-xl bg-muted" />)}
    </div>
  );
}
