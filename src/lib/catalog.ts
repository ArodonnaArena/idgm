import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { currentPrice } from "@/lib/price";
import type { Prisma } from "@/generated/prisma/client";

/* Public shop and property data. Cached, and refreshed the moment staff change something or stock moves.
 * Prices here are for display; the cart and checkout always ask the database again (lib/quote.ts). */

const cardSelect = {
  id: true, slug: true, name: true, unit: true, priceKobo: true, salePriceKobo: true, saleEndsAt: true, stock: true, lowStockAt: true,
  category: { select: { name: true, slug: true } },
  images: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
} satisfies Prisma.ProductSelect;

function toCard(p: Prisma.ProductGetPayload<{ select: typeof cardSelect }>) {
  return { id: p.id, slug: p.slug, name: p.name, unit: p.unit, stock: p.stock, lowStockAt: p.lowStockAt, category: p.category, image: p.images[0]?.url ?? null, price: currentPrice(p) };
}
export type ProductCardData = ReturnType<typeof toCard>;

export async function getCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  return db.category.findMany({ orderBy: [{ position: "asc" }, { name: "asc" }], select: { id: true, name: true, slug: true, description: true, _count: { select: { products: { where: { status: "ACTIVE" } } } } } });
}

export async function getFeaturedProducts() {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  return (await db.product.findMany({ where: { status: "ACTIVE" }, orderBy: [{ featured: "desc" }, { createdAt: "desc" }], take: 4, select: cardSelect })).map(toCard);
}

export const PAGE_SIZE = 24;
export const sorts = { new: "Newest", low: "Price, low to high", high: "Price, high to low" } as const;
export type ShopFilter = { q: string; category: string; sort: keyof typeof sorts; inStock: boolean; page: number };

export async function getProducts(f: ShopFilter) {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  const where: Prisma.ProductWhereInput = {
    status: "ACTIVE",
    ...(f.category ? { category: { slug: f.category } } : {}),
    ...(f.inStock ? { stock: { gt: 0 } } : {}),
    // Every word must appear somewhere.
    AND: f.q.split(/\s+/).filter(Boolean).slice(0, 6).map((w) => ({
      OR: [{ name: { contains: w, mode: "insensitive" } }, { description: { contains: w, mode: "insensitive" } }, { category: { name: { contains: w, mode: "insensitive" } } }],
    })),
  };
  const orderBy: Prisma.ProductOrderByWithRelationInput[] = [f.sort === "low" ? { priceKobo: "asc" } : f.sort === "high" ? { priceKobo: "desc" } : { createdAt: "desc" }, { id: "asc" }];
  const [rows, total] = await Promise.all([
    db.product.findMany({ where, orderBy, skip: (f.page - 1) * PAGE_SIZE, take: PAGE_SIZE, select: cardSelect }),
    db.product.count({ where }),
  ]);
  return { items: rows.map(toCard), total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getProduct(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");
  const p = await db.product.findFirst({
    where: { slug, status: "ACTIVE" },
    include: { category: { select: { id: true, name: true, slug: true } }, images: { orderBy: { position: "asc" }, select: { url: true } } },
  });
  if (!p) return null;
  const more = await db.product.findMany({ where: { status: "ACTIVE", categoryId: p.categoryId, id: { not: p.id } }, orderBy: { createdAt: "desc" }, take: 4, select: cardSelect });
  return { ...p, price: currentPrice(p), more: more.map(toCard) };
}

const propertyCard = {
  id: true, slug: true, title: true, listing: true, type: true, status: true, priceNaira: true, rentPeriod: true, area: true, city: true, state: true, hideLocation: true, bedrooms: true, bathrooms: true, sizeSqm: true,
  images: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
} satisfies Prisma.PropertySelect;
export type PropertyCardData = Prisma.PropertyGetPayload<{ select: typeof propertyCard }>;
/**
 * What the public may see of a property. A private one loses its area and town here, so they are never
 * sent to the browser at all. Land has no bedrooms or bathrooms.
 */
function forPublic<T extends { type: string; hideLocation: boolean; area: string; city: string; bedrooms: number | null; bathrooms: number | null }>(p: T): T {
  const land = p.type === "LAND";
  return { ...p, ...(p.hideLocation ? { area: "", city: "" } : {}), ...(land ? { bedrooms: null, bathrooms: null } : {}) };
}

const visible = { in: ["AVAILABLE", "UNDER_OFFER"] } satisfies Prisma.PropertyWhereInput["status"];

export async function getProperties(f: { listing?: "SALE" | "RENT"; type?: "HOUSE" | "APARTMENT" | "LAND" | "COMMERCIAL"; state?: string; take?: number }) {
  "use cache";
  cacheLife("hours");
  cacheTag("properties");
  const list = await db.property.findMany({
    where: { status: visible, listing: f.listing, type: f.type, state: f.state },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    take: f.take ?? 60,
    select: propertyCard,
  });
  return list.map(forPublic);
}

export async function getPropertyStates() {
  "use cache";
  cacheLife("hours");
  cacheTag("properties");
  return (await db.property.findMany({ where: { status: visible }, distinct: ["state"], orderBy: { state: "asc" }, select: { state: true } })).map((r) => r.state);
}

export async function getProperty(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("properties");
  const p = await db.property.findFirst({ where: { slug, status: visible }, include: { images: { orderBy: { position: "asc" }, select: { url: true } } } });
  return p && forPublic(p);
}

export async function getSitemapItems() {
  "use cache";
  cacheLife("hours");
  cacheTag("products", "properties");
  const select = { slug: true, updatedAt: true } as const;
  const [products, properties] = await Promise.all([db.product.findMany({ where: { status: "ACTIVE" }, select }), db.property.findMany({ where: { status: visible }, select })]);
  return { products, properties };
}
