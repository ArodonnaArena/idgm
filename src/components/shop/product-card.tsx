import Image from "next/image";
import Link from "next/link";
import { SproutIcon } from "lucide-react";
import { QuickAdd } from "@/components/shop/quick-add";
import type { ProductCardData } from "@/lib/catalog";
import { formatKobo } from "@/lib/format";

export function Price({ price, className = "text-lg" }: { price: { kobo: number; wasKobo: number | null }; className?: string }) {
  return (
    <p className={`font-semibold tabular-nums ${className}`}>
      {formatKobo(price.kobo)}
      {price.wasKobo ? <s className="ml-2 text-[0.8em] font-normal text-muted-foreground"><span className="sr-only">was </span>{formatKobo(price.wasKobo)}</s> : null}
    </p>
  );
}

/** "Save 7%", rounded down so it never promises more than the real saving. */
export const savingPercent = (price: { kobo: number; wasKobo: number | null }) => (price.wasKobo ? Math.floor(((price.wasKobo - price.kobo) / price.wasKobo) * 100) : 0);

export function ProductPhoto({ src, alt, sizes, priority, className = "" }: { src: string | null; alt: string; sizes: string; priority?: boolean; className?: string }) {
  return src ? (
    <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={`object-cover ${className}`} />
  ) : (
    <span className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_40%,var(--secondary),var(--muted))] text-leaf/45"><SproutIcon className="size-12" aria-hidden /></span>
  );
}

export function ProductCard({ p }: { p: ProductCardData }) {
  const soldOut = p.stock <= 0;
  const save = savingPercent(p.price);
  const low = !soldOut && p.stock <= p.lowStockAt;
  return (
    <article className="group relative">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
        <ProductPhoto src={p.image} alt="" sizes="(min-width: 1024px) 300px, 50vw" className={`transition-transform duration-500 ease-out group-hover:scale-[1.04] ${soldOut ? "opacity-60 grayscale-[60%]" : ""}`} />
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5">
          {soldOut ? <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white">Sold out</span> : null}
          {!soldOut && save > 0 ? <span className="rounded-full bg-gold px-2.5 py-1 text-xs font-bold text-ink tabular-nums">Save {save}%</span> : null}
          {low ? <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-clay">Only {p.stock} left</span> : null}
        </div>
        {soldOut ? null : <QuickAdd id={p.id} name={p.name} stock={p.stock} />}
      </div>
      <p className="mt-3 text-[13px] text-muted-foreground">{p.category.name}</p>
      <h3 className="font-sans text-base leading-snug font-semibold tracking-normal text-foreground">
        <Link href={`/shop/${p.slug}`} className="underline-offset-4 outline-none group-hover:underline after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring">{p.name}</Link>
      </h3>
      {p.unit ? <p className="text-sm text-muted-foreground">{p.unit}</p> : null}
      <Price price={p.price} className="mt-1.5 text-lg text-ink" />
    </article>
  );
}

export function ProductGrid({ items }: { items: ProductCardData[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">
      {items.map((p) => <li key={p.id}><ProductCard p={p} /></li>)}
    </ul>
  );
}
