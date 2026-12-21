import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/console/action-button";
import { EmptyState, PageHeader } from "@/components/console/console-shell";
import { ProductForm } from "@/components/console/product-form";
import { deleteProduct } from "@/lib/actions/admin-catalog";
import { db } from "@/lib/db";
import { dateInput } from "@/lib/format";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Product" };

export default async function AdminProduct({ params }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  await requireRole(["STAFF"], `/admin/products/${id}`);
  const isNew = id === "new";
  const [p, categories] = await Promise.all([
    isNew ? null : db.product.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } }, _count: { select: { orderItems: true } } } }),
    db.category.findMany({ orderBy: { position: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!isNew && !p) notFound();
  return (
    <div className="max-w-3xl">
      <Link href="/admin/products" className="text-sm text-muted-foreground hover:underline">← All products</Link>
      <PageHeader title={p?.name ?? "New product"} actions={p?.status === "ACTIVE" ? <Link href={`/shop/${p.slug}`} className="font-medium text-primary hover:underline">See it in the shop</Link> : null} />
      {categories.length ? (
        <ProductForm
          key={id}
          id={p?.id ?? null}
          categories={categories}
          initial={{
            name: p?.name ?? "", sku: p?.sku ?? "", unit: p?.unit ?? "", description: p?.description ?? "", categoryId: p?.categoryId ?? "",
            price: p ? String(p.priceKobo / 100) : "", salePrice: p?.salePriceKobo ? String(p.salePriceKobo / 100) : "", saleEndsAt: dateInput(p?.saleEndsAt),
            stock: p?.stock ?? 0, lowStockAt: p?.lowStockAt ?? 5, weightKg: (p?.weightGrams ?? 0) / 1000, status: p?.status ?? "DRAFT", featured: p?.featured ?? false, images: p?.images.map((i) => i.url) ?? [],
          }}
        />
      ) : <EmptyState title="Add a category first"><Link href="/admin/categories" className="text-primary underline">Go to categories</Link></EmptyState>}
      {p && !p._count.orderItems ? (
        <div className="mt-10 border-t pt-5"><ActionButton variant="destructive" action={deleteProduct.bind(null, p.id)} confirm={{ title: `Delete ${p.name}?`, body: "This can't be undone.", confirmLabel: "Delete", destructive: true }}>Delete this product</ActionButton></div>
      ) : null}
    </div>
  );
}
