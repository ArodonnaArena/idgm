import "server-only";
import { db } from "@/lib/db";
import { formatKobo } from "@/lib/format";
import { currentPrice, MAX_LINES, MAX_ORDER_KOBO, MAX_PER_ITEM } from "@/lib/price";
import { getDelivery } from "@/lib/settings";

export type CartLine = { id: string; qty: number };
export type QuoteInput = { lines: CartLine[]; method: "DELIVERY" | "PICKUP"; state?: string; coupon?: string };

export type QuoteItem = {
  id: string;
  slug: string;
  name: string;
  sku: string;
  unit: string | null;
  image: string | null;
  priceKobo: number;
  wasKobo: number | null;
  qty: number;
  stock: number;
};

export type Quote = {
  items: QuoteItem[];
  /** Plain-language notes about anything that changed, e.g. "Only 3 left". */
  notices: string[];
  subtotalKobo: number;
  discountKobo: number;
  deliveryKobo: number | null; // null until a state is chosen
  deliveryEta: string | null;
  totalKobo: number;
  coupon: { id: string; code: string; label: string } | null;
  couponError: string | null;
  pickup: boolean;
  pickupNote: string;
  freeOverKobo: number;
};

/**
 * The one place that decides what a cart costs. The browser only ever sends product ids, quantities, a state
 * and a code; every price comes from the database. The cart page, checkout and order creation all use this.
 */
export async function quoteCart(input: QuoteInput): Promise<Quote> {
  const wanted = new Map<string, number>();
  for (const l of input.lines.slice(0, MAX_LINES)) {
    const qty = Math.floor(Number(l.qty));
    if (typeof l.id === "string" && qty > 0) wanted.set(l.id, Math.min(MAX_PER_ITEM, (wanted.get(l.id) ?? 0) + qty));
  }
  const [products, delivery] = await Promise.all([
    db.product.findMany({
      where: { id: { in: [...wanted.keys()] }, status: "ACTIVE" },
      select: {
        id: true, slug: true, name: true, sku: true, unit: true, priceKobo: true, salePriceKobo: true, saleEndsAt: true, stock: true, weightGrams: true,
        images: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
      },
    }),
    getDelivery(),
  ]);
  const byId = new Map(products.map((p) => [p.id, p]));
  const now = new Date();
  const notices: string[] = [];
  const items: QuoteItem[] = [];
  let grams = 0;
  let gone = 0;

  for (const [id, asked] of wanted) {
    const p = byId.get(id);
    if (!p) {
      gone++;
      continue;
    }
    if (p.stock <= 0) {
      notices.push(`${p.name} has sold out, so we've left it out of the total.`);
      continue;
    }
    const qty = Math.min(asked, p.stock);
    if (qty < asked) notices.push(`Only ${p.stock} of ${p.name} left, so we've changed the quantity.`);
    const price = currentPrice(p, now);
    grams += p.weightGrams * qty;
    items.push({ id, slug: p.slug, name: p.name, sku: p.sku, unit: p.unit, image: p.images[0]?.url ?? null, priceKobo: price.kobo, wasKobo: price.wasKobo, qty, stock: p.stock });
  }
  if (gone) notices.push(gone === 1 ? "One item is no longer sold, so we've removed it." : `${gone} items are no longer sold, so we've removed them.`);

  const subtotalKobo = items.reduce((s, i) => s + i.priceKobo * i.qty, 0);
  if (subtotalKobo > MAX_ORDER_KOBO) notices.push(`Orders above ${formatKobo(MAX_ORDER_KOBO)} need a wholesale quote. Please contact us.`);

  // Coupon
  let coupon: Quote["coupon"] = null;
  let couponError: string | null = null;
  let discountKobo = 0;
  let freeDelivery = false;
  const code = input.coupon?.trim().toUpperCase().slice(0, 40);
  if (code && items.length) {
    const c = await db.coupon.findUnique({ where: { code }, include: { _count: { select: { orders: { where: { paidAt: { not: null }, status: { not: "CANCELLED" } } } } } } });
    if (!c || !c.active) couponError = "We don't recognise that code.";
    else if (c.endsAt && c.endsAt < now) couponError = "That code has expired.";
    else if (c.maxUses !== null && c._count.orders >= c.maxUses) couponError = "That code has been used up.";
    else if (subtotalKobo < c.minSubtotalKobo) couponError = `Spend ${formatKobo(c.minSubtotalKobo)} or more to use that code.`;
    else {
      if (c.kind === "PERCENT") discountKobo = Math.floor((subtotalKobo * Math.min(100, c.value)) / 100);
      if (c.kind === "FIXED") discountKobo = Math.min(subtotalKobo, c.value);
      if (c.kind === "FREE_DELIVERY") freeDelivery = true;
      coupon = { id: c.id, code: c.code, label: c.kind === "PERCENT" ? `${c.value}% off` : c.kind === "FIXED" ? `${formatKobo(c.value)} off` : "Free delivery" };
    }
  }

  // Delivery
  const d = delivery.settings;
  let deliveryKobo: number | null = null;
  let deliveryEta: string | null = null;
  if (input.method === "PICKUP" && d.pickup) deliveryKobo = 0;
  else if (input.state) {
    const rate = delivery.rates.find((r) => r.state === input.state);
    const extraKg = Math.max(0, Math.ceil(grams / 1000 - d.includedKg));
    const free = freeDelivery || (d.freeOverKobo > 0 && subtotalKobo - discountKobo >= d.freeOverKobo);
    deliveryKobo = free ? 0 : (rate?.feeKobo ?? d.otherFeeKobo) + extraKg * d.extraKgKobo;
    deliveryEta = rate?.eta ?? d.otherEta;
  }

  return {
    items, notices, subtotalKobo, discountKobo, deliveryKobo, deliveryEta,
    totalKobo: subtotalKobo - discountKobo + (deliveryKobo ?? 0),
    coupon, couponError, pickup: d.pickup, pickupNote: d.pickupNote, freeOverKobo: d.freeOverKobo,
  };
}
