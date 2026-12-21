/** The price right now, taking a running sale into account. Used on the server and in the browser. */
export function currentPrice(p: { priceKobo: number; salePriceKobo: number | null; saleEndsAt: Date | null }, now = new Date()) {
  const onSale = p.salePriceKobo !== null && p.salePriceKobo < p.priceKobo && (!p.saleEndsAt || p.saleEndsAt > now);
  return { kobo: onSale ? p.salePriceKobo! : p.priceKobo, wasKobo: onSale ? p.priceKobo : null };
}

export const MAX_PER_ITEM = 500;
export const MAX_LINES = 60;
/** Order totals are whole-number kobo columns; this keeps them far from the limit (₦20 million). */
export const MAX_ORDER_KOBO = 2_000_000_000;
