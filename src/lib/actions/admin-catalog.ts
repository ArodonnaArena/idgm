"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { states } from "@/lib/company";
import { db } from "@/lib/db";
import { endOfLagosDay, parseNaira, slugify } from "@/lib/format";
import { assertRole } from "@/lib/session";
import { deleteObject, keyFromUrl, newKey, parseKey, publicUrl, UPLOAD_RULES, uploadTarget, type UploadTarget } from "@/lib/storage";
import { verifyUpload } from "@/lib/upload-checks";
import type { Role } from "@/generated/prisma/enums";

type Result<T = object> = ({ ok: true; message?: string } & T) | { ok: false; error: string };
class Stop extends Error {}

async function run<T extends object>(roles: Role[], fn: (userId: string) => Promise<{ message?: string } & T>): Promise<Result<T>> {
  try {
    const user = await assertRole(roles);
    const out = await fn(user.id);
    refresh();
    return { ok: true, ...out };
  } catch (e) {
    if (e instanceof Stop) return { ok: false, error: e.message };
    if (e instanceof z.ZodError) return { ok: false, error: e.issues[0]?.message ?? "Check the form." };
    if (e && typeof e === "object" && "code" in e && e.code === "P2002") return { ok: false, error: "That name or code is already used by another item." };
    console.error("Catalogue action failed", e);
    return { ok: false, error: "That didn't work. Please try again." };
  }
}
const log = (actorId: string, action: string, targetType: string, targetId: string, details: Record<string, string>) => db.auditLog.create({ data: { actorId, action, targetType, targetId, details } });

/* ───────────── Photos ───────────── */

export async function requestPhotoUpload(kind: "product" | "property", file: { type: string; size: number }): Promise<{ ok: true; key: string; target: UploadTarget } | { ok: false; error: string }> {
  try {
    const user = await assertRole(["STAFF"]);
    if (kind !== "product" && kind !== "property") return { ok: false, error: "Unknown kind of photo." };
    const rules = UPLOAD_RULES[kind];
    if (!(rules.types as readonly string[]).includes(file.type)) return { ok: false, error: "Use a JPG, PNG or WebP photo." };
    if (!(file.size > 0) || file.size > rules.maxBytes) return { ok: false, error: "That photo is too big. The limit is 5 MB." };
    const key = newKey(kind, user.id, file.type);
    return { ok: true, key, target: await uploadTarget(key, file.type, rules.maxBytes) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "The upload didn't work." };
  }
}

/** Each entry is a photo already on this item (its address) or a new upload (its key). Anything else is refused. */
async function resolvePhotos(kind: "product" | "property", list: string[], existing: string[], userId: string) {
  return Promise.all(
    list.map(async (x) => {
      if (existing.includes(x)) return x;
      if (!parseKey(x)) throw new Stop("One of the photos couldn't be used. Please add it again.");
      try {
        await verifyUpload(x, kind, userId);
      } catch (e) {
        throw new Stop(e instanceof Error ? e.message : "One of the photos couldn't be used.");
      }
      return publicUrl(x);
    }),
  );
}
const removePhotos = (urls: string[]) => Promise.all(urls.map((u) => keyFromUrl(u)).filter((k) => k !== null).map(deleteObject));

/** Keeps the address of an existing page; otherwise adds -2, -3 and so on until it is free. */
async function freeSlug(base: string, taken: (slug: string) => Promise<boolean>) {
  const root = slugify(base) || "item";
  for (let n = 1; n < 100; n++) {
    const slug = n === 1 ? root : `${root}-${n}`;
    if (!(await taken(slug))) return slug;
  }
  throw new Stop("Please choose a different name.");
}

/* ───────────── Products ───────────── */

const money = (label: string) =>
  z.string().transform((v, ctx) => {
    const k = parseNaira(v);
    if (k === null || k > 1_000_000_000) {
      ctx.addIssue({ code: "custom", message: `Enter ${label} as a number, like 18,500.` });
      return z.NEVER;
    }
    return k;
  });
const optional = <T extends z.ZodType>(s: T) => z.union([z.literal("").transform(() => null), s]);
const whole = (label: string, max: number) => z.coerce.number({ message: `Enter ${label} as a whole number.` }).int(`Enter ${label} as a whole number.`).min(0, `${label} can't be below zero.`).max(max, `${label} is too high.`);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.").transform(endOfLagosDay);

const productSchema = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(120),
  sku: z.string().trim().min(2, "Enter a product code.").max(40).transform((s) => s.toUpperCase()),
  unit: z.string().trim().max(60),
  description: z.string().trim().max(5000),
  categoryId: z.string().min(1, "Choose a category."),
  price: money("the price"),
  salePrice: optional(money("the sale price")),
  saleEndsAt: optional(day),
  stock: whole("Stock", 1_000_000),
  lowStockAt: whole("The low stock level", 1_000_000),
  weightKg: z.coerce.number({ message: "Enter the weight in kg." }).min(0).max(5000),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  featured: z.boolean(),
  images: z.array(z.string().max(500)).max(8, "Use up to 8 photos."),
  /** The stock level when the form was opened, so a sale in the meantime isn't overwritten. */
  stockWas: z.number().int().optional(),
});

export async function saveProduct(id: string | null, input: z.input<typeof productSchema>): Promise<Result<{ id: string; images: string[]; stock: number }>> {
  return run(["STAFF"], async (userId) => {
    const { price, salePrice, weightKg, images, stock, stockWas, unit, ...v } = productSchema.parse(input);
    if (salePrice !== null && salePrice >= price) throw new Stop("The sale price must be lower than the normal price.");
    if (price < 10_000) throw new Stop("The price must be at least ₦100.");
    const before = id ? await db.product.findUnique({ where: { id }, include: { images: true } }) : null;
    if (id && !before) throw new Stop("That product no longer exists.");
    if (!(await db.category.findUnique({ where: { id: v.categoryId }, select: { id: true } }))) throw new Stop("Choose a category.");
    const old = before?.images.map((i) => i.url) ?? [];
    const urls = await resolvePhotos("product", images, old, userId);
    const data = { ...v, unit: unit || null, priceKobo: price, salePriceKobo: salePrice, weightGrams: Math.round(weightKg * 1000) };
    const photos = { create: urls.map((url, position) => ({ url, position })) };

    const saved = await db.$transaction(async (t) => {
      if (!before) {
        const slug = await freeSlug(v.name, async (s) => !!(await t.product.findUnique({ where: { slug: s }, select: { id: true } })));
        return t.product.create({ data: { ...data, slug, stock, images: photos } });
      }
      // Only touch stock if it was edited, and only if nobody bought one while the form was open.
      if (stockWas === undefined || stock !== stockWas) {
        const moved = await t.product.updateMany({ where: { id: before.id, ...(stockWas === undefined ? {} : { stock: stockWas }) }, data: { stock } });
        if (!moved.count) throw new Stop("The stock level changed while you were editing (someone may have bought one). Refresh the page and try again.");
      }
      await t.productImage.deleteMany({ where: { productId: before.id } });
      return t.product.update({ where: { id: before.id }, data: { ...data, images: photos } });
    });
    await log(userId, before ? "product.updated" : "product.created", "product", saved.id, { name: saved.name });
    await removePhotos(old.filter((u) => !urls.includes(u)));
    updateTag("products");
    return { id: saved.id, images: urls, stock: saved.stock, message: "Product saved." };
  });
}

export async function deleteProduct(id: string): Promise<Result> {
  return run(["STAFF"], async (userId) => {
    const p = await db.product.findUnique({ where: { id }, include: { images: true, _count: { select: { orderItems: true } } } });
    if (!p) throw new Stop("That product no longer exists.");
    if (p._count.orderItems) throw new Stop("This product has been ordered, so it can't be deleted. Archive it instead.");
    await db.product.delete({ where: { id } });
    await log(userId, "product.deleted", "product", id, { name: p.name });
    await removePhotos(p.images.map((i) => i.url));
    updateTag("products");
    return { message: "Product deleted." };
  });
}

/* ───────────── Categories ───────────── */

const categorySchema = z.object({ name: z.string().trim().min(2, "Enter a name.").max(60), description: z.string().trim().max(200), position: whole("The order", 999) });

export async function saveCategory(id: string | null, input: z.input<typeof categorySchema>): Promise<Result> {
  return run(["STAFF"], async (userId) => {
    const { description, ...v } = categorySchema.parse(input);
    const data = { ...v, description: description || null };
    const c = id
      ? await db.category.update({ where: { id }, data })
      : await db.category.create({ data: { ...data, slug: await freeSlug(v.name, async (s) => !!(await db.category.findUnique({ where: { slug: s }, select: { id: true } }))) } });
    await log(userId, "category.saved", "category", c.id, { name: c.name });
    updateTag("products");
    return { message: "Category saved." };
  });
}

export async function deleteCategory(id: string): Promise<Result> {
  return run(["STAFF"], async (userId) => {
    const c = await db.category.findUnique({ where: { id }, include: { _count: { select: { products: true } } } });
    if (!c) throw new Stop("That category no longer exists.");
    if (c._count.products) throw new Stop("Move its products to another category first.");
    await db.category.delete({ where: { id } });
    await log(userId, "category.deleted", "category", id, { name: c.name });
    updateTag("products");
    return { message: "Category deleted." };
  });
}

/* ───────────── Coupons (money, so admins only) ───────────── */

const couponSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,30}$/, "Use 3 to 30 letters, numbers or dashes for the code."),
  kind: z.enum(["PERCENT", "FIXED", "FREE_DELIVERY"]),
  value: z.string(),
  minSpend: optional(money("the smallest spend")),
  maxUses: optional(whole("The number of uses", 1_000_000)),
  endsAt: optional(day),
});

export async function createCoupon(input: z.input<typeof couponSchema>): Promise<Result> {
  return run([], async (userId) => {
    const v = couponSchema.parse(input);
    let value = 0;
    if (v.kind === "PERCENT") {
      value = Number(v.value);
      if (!Number.isInteger(value) || value < 1 || value > 90) throw new Stop("Enter a percentage from 1 to 90.");
    }
    if (v.kind === "FIXED") {
      value = parseNaira(v.value) ?? 0;
      if (value < 100 || value > 1_000_000_000) throw new Stop("Enter the amount off in naira.");
    }
    const c = await db.coupon.create({ data: { code: v.code, kind: v.kind, value, minSubtotalKobo: v.minSpend ?? 0, maxUses: v.maxUses, endsAt: v.endsAt } });
    await log(userId, "coupon.created", "coupon", c.id, { name: c.code });
    return { message: "Code created." };
  });
}

export async function setCouponActive(id: string, active: boolean): Promise<Result> {
  return run([], async (userId) => {
    const c = await db.coupon.update({ where: { id }, data: { active: active === true } });
    await log(userId, active ? "coupon.on" : "coupon.off", "coupon", id, { name: c.code });
    return { message: active ? "Code turned on." : "Code turned off." };
  });
}

/* ───────────── Property ───────────── */

const propertySchema = z.object({
  title: z.string().trim().min(5, "Enter a title.").max(140),
  description: z.string().trim().max(8000),
  listing: z.enum(["SALE", "RENT"]),
  type: z.enum(["HOUSE", "APARTMENT", "LAND", "COMMERCIAL"]),
  status: z.enum(["DRAFT", "AVAILABLE", "UNDER_OFFER", "CLOSED"]),
  featured: z.boolean(),
  price: z.string().transform((v, ctx) => {
    const t = v.replace(/[₦,\s]/g, "");
    if (!t) return null;
    const n = Number(t);
    if (!Number.isInteger(n) || n < 1 || n > 2_000_000_000) {
      ctx.addIssue({ code: "custom", message: "Enter the price in whole naira (up to ₦2 billion), or leave it empty." });
      return z.NEVER;
    }
    return n;
  }),
  rentPeriod: z.enum(["year", "month"]),
  area: z.string().trim().min(2, "Enter the area.").max(100),
  city: z.string().trim().min(2, "Enter the town or city.").max(100),
  state: z.enum(states, { message: "Choose a state." }),
  hideLocation: z.boolean(),
  bedrooms: optional(whole("Bedrooms", 100)),
  bathrooms: optional(whole("Bathrooms", 100)),
  sizeSqm: optional(whole("The size", 100_000_000)),
  features: z.string().max(3000).transform((s) => [...new Set(s.split("\n").map((x) => x.trim().slice(0, 100)).filter(Boolean))].slice(0, 30)),
  images: z.array(z.string().max(500)).max(20, "Use up to 20 photos."),
});

export async function saveProperty(id: string | null, input: z.input<typeof propertySchema>): Promise<Result<{ id: string; images: string[] }>> {
  return run(["STAFF"], async (userId) => {
    const { price, images, rentPeriod, ...v } = propertySchema.parse(input);
    const before = id ? await db.property.findUnique({ where: { id }, include: { images: true } }) : null;
    if (id && !before) throw new Stop("That property no longer exists.");
    const old = before?.images.map((i) => i.url) ?? [];
    const urls = await resolvePhotos("property", images, old, userId);
    const land = v.type === "LAND";
    const data = { ...v, bedrooms: land ? null : v.bedrooms, bathrooms: land ? null : v.bathrooms, priceNaira: price, rentPeriod: v.listing === "RENT" ? rentPeriod : null };
    // The web address is made from the title and the place. For a private listing, use the state, not the area.
    const slugBase = `${v.title} ${v.hideLocation ? v.state : v.area}`;
    const slugFree = async (s: string) => !!(await db.property.findFirst({ where: { slug: s, id: { not: before?.id ?? "" } }, select: { id: true } }));
    // Made private later: give it a new address if the old one names the area or town.
    const exposed = !!before && v.hideLocation && [v.area, v.city].some((w) => slugify(w) && before.slug.includes(slugify(w)));
    const slug = !before || exposed ? await freeSlug(slugBase, slugFree) : undefined;
    const photos = { create: urls.map((url, position) => ({ url, position })) };
    const saved = await db.$transaction(async (t) => {
      if (!before) return t.property.create({ data: { ...data, images: photos, slug: slug! } });
      await t.propertyImage.deleteMany({ where: { propertyId: before.id } });
      return t.property.update({ where: { id: before.id }, data: { ...data, images: photos, ...(slug ? { slug } : {}) } });
    });
    await log(userId, before ? "property.updated" : "property.created", "property", saved.id, { name: saved.title });
    await removePhotos(old.filter((u) => !urls.includes(u)));
    updateTag("properties");
    return { id: saved.id, images: urls, message: "Property saved." };
  });
}

export async function deleteProperty(id: string): Promise<Result> {
  return run(["STAFF"], async (userId) => {
    const p = await db.property.delete({ where: { id }, include: { images: true } });
    await log(userId, "property.deleted", "property", id, { name: p.title });
    await removePhotos(p.images.map((i) => i.url));
    updateTag("properties");
    return { message: "Property deleted." };
  });
}

/* ───────────── Messages ───────────── */

export async function setHandled(id: string, handled: boolean): Promise<Result> {
  return run(["STAFF"], async () => {
    await db.enquiry.update({ where: { id }, data: { handledAt: handled ? new Date() : null } });
    return { message: handled ? "Marked as answered." : "Moved back to waiting." };
  });
}
