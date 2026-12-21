const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
const nairaExact = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 2 });

/** Shop money is stored in kobo. Shows kobo only when there are some. */
export function formatKobo(kobo: number) {
  return kobo % 100 === 0 ? naira.format(kobo / 100) : nairaExact.format(kobo / 100);
}

/** "₦120,000,000", "₦2,500,000 a year", or "Price on request". */
export function formatPropertyPrice(p: { priceNaira: number | null; listing: "SALE" | "RENT"; rentPeriod: string | null }) {
  if (!p.priceNaira) return "Price on request";
  return naira.format(p.priceNaira) + (p.listing === "RENT" ? ` a ${p.rentPeriod ?? "year"}` : "");
}

/** Reads "18,500" or "18500.50" typed by a person into kobo. Null when it isn't a price. */
export function parseNaira(text: string): number | null {
  const t = text.replace(/[₦,\s]/g, "");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-+|-+$/g, "");
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

const dateFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
const dateTimeFmt = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

/** "17 Dec 2026", in Lagos time. */
export const formatDate = (d: Date) => dateFmt.format(d);
/** "17 Dec, 9:41 pm", in Lagos time. */
export const formatDateTime = (d: Date) => dateTimeFmt.format(d);

/** For <input type="date">: the Lagos calendar day. */
export const dateInput = (d: Date | null | undefined) => (d ? new Date(d.getTime() + 3_600_000).toISOString().slice(0, 10) : "");
/** The last moment of a Lagos day typed as 2026-12-31. */
export const endOfLagosDay = (day: string) => new Date(`${day}T23:59:59+01:00`);

export const propertyTypeLabel = { HOUSE: "House", APARTMENT: "Apartment", LAND: "Land", COMMERCIAL: "Commercial" } as const;
export const listingLabel = { SALE: "For sale", RENT: "To rent" } as const;
