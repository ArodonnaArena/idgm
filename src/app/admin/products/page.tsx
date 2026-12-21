import type { Metadata } from "next";
import Link from "next/link";
import { ProductBadge } from "@/components/console/badges";
import { EmptyState, PageHeader } from "@/components/console/console-shell";
import { Filters, pageOf, Pager, textOf } from "@/components/console/filters";
import { ProductPhoto } from "@/components/shop/product-card";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatKobo } from "@/lib/format";
import { currentPrice } from "@/lib/price";
import { requireRole } from "@/lib/session";
import type { Prisma } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Products" };
const SIZE = 40;

export default async function AdminProducts({ searchParams }: PageProps<"/admin/products">) {
  await requireRole(["STAFF"], "/admin/products");
  const sp = await searchParams;
  const q = textOf(sp.q);
  const page = pageOf(sp.page);
  const views: Record<string, Prisma.ProductWhereInput> = { "": { status: { not: "ARCHIVED" } }, live: { status: "ACTIVE" }, draft: { status: "DRAFT" }, low: { status: "ACTIVE", stock: { lte: db.product.fields.lowStockAt } }, archived: { status: "ARCHIVED" } };
  const show = Object.hasOwn(views, textOf(sp.show)) ? textOf(sp.show) : "";
  const like = { contains: q, mode: "insensitive" } as const;
  const where: Prisma.ProductWhereInput = { ...views[show], ...(q ? { OR: [{ name: like }, { sku: like }] } : {}) };
  const [rows, total] = await Promise.all([
    db.product.findMany({ where, orderBy: { updatedAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { category: true, images: { orderBy: { position: "asc" }, take: 1 } } }),
    db.product.count({ where }),
  ]);
  return (
    <>
      <PageHeader title="Products" actions={<Link href="/admin/products/new" className={buttonVariants()}>Add a product</Link>} />
      <Filters path="/admin/products" q={q} param="show" value={show} placeholder="Search by name or code" options={[["", "All"], ["live", "On sale"], ["draft", "Drafts"], ["low", "Running low"], ["archived", "Archived"]]} />
      {rows.length ? (
        <>
          <ul className="divide-y rounded-lg border">
            {rows.map((p) => (
              <li key={p.id} className="relative flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 hover:bg-muted/60">
                <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-muted [&_svg]:size-6"><ProductPhoto src={p.images[0]?.url ?? null} alt="" sizes="48px" /></div>
                <div className="min-w-0 flex-1 basis-44"><Link href={`/admin/products/${p.id}`} className="font-semibold after:absolute after:inset-0">{p.name}</Link><p className="text-sm text-muted-foreground">{p.sku}, {p.category.name}</p></div>
                <span className={p.stock <= p.lowStockAt ? "font-semibold text-destructive" : ""}>{p.stock} in stock</span>
                <ProductBadge status={p.status} />
                <span className="ml-auto text-right font-semibold tabular-nums sm:w-28">{formatKobo(currentPrice(p).kobo)}</span>
              </li>
            ))}
          </ul>
          <Pager path="/admin/products" params={{ ...(q && { q }), ...(show && { show }) }} page={page} total={total} size={SIZE} />
        </>
      ) : <EmptyState title={q || show ? "No products match that" : "No products yet"} />}
    </>
  );
}
