import Image from "next/image";
import Link from "next/link";
import { BathIcon, BedDoubleIcon, BuildingIcon, MapPinIcon, RulerIcon } from "lucide-react";
import type { PropertyCardData } from "@/lib/catalog";
import { stateLabel } from "@/lib/company";
import { formatPropertyPrice, listingLabel, propertyTypeLabel } from "@/lib/format";

/** "House · 4 bedrooms · 3 bathrooms · 450 m²" */
export function propertyFacts(p: { type: PropertyCardData["type"]; bedrooms: number | null; bathrooms: number | null; sizeSqm: number | null }) {
  const n = (x: number | null, w: string) => (x ? `${x} ${w}${x === 1 ? "" : "s"}` : null);
  return [propertyTypeLabel[p.type], n(p.bedrooms, "bedroom"), n(p.bathrooms, "bathroom"), p.sizeSqm ? `${p.sizeSqm.toLocaleString("en-NG")} m²` : null].filter(Boolean).join(" · ");
}

/** "Benue State" for a private listing, otherwise "Area, Town" (and the state when asked for). */
export function placeLine(p: { hideLocation: boolean; area: string; city: string; state: string }, withState = false) {
  const state = p.state === "FCT" ? stateLabel(p.state) : `${p.state} State`;
  if (p.hideLocation) return state;
  return [...new Set([p.area, p.city, ...(withState ? [stateLabel(p.state)] : [])])].join(", ");
}

export function PropertyPhoto({ src, alt, sizes, priority }: { src?: string; alt: string; sizes: string; priority?: boolean }) {
  return src ? <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" /> : <span className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_40%,var(--secondary),var(--muted))] text-leaf/45"><BuildingIcon className="size-14" aria-hidden /></span>;
}

export function PropertyCard({ p }: { p: PropertyCardData }) {
  const facts = [
    p.bedrooms ? { icon: BedDoubleIcon, text: `${p.bedrooms} bed${p.bedrooms === 1 ? "" : "s"}` } : null,
    p.bathrooms ? { icon: BathIcon, text: `${p.bathrooms} bath${p.bathrooms === 1 ? "" : "s"}` } : null,
    p.sizeSqm ? { icon: RulerIcon, text: `${p.sizeSqm.toLocaleString("en-NG")} m²` } : null,
  ].filter((f) => f !== null);
  return (
    <article className="group relative">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
        <PropertyPhoto src={p.images[0]?.url} alt="" sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" />
        <div className="absolute top-3 left-3 flex gap-1.5">
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${p.status === "UNDER_OFFER" ? "bg-gold text-ink" : "bg-ink text-white"}`}>{p.status === "UNDER_OFFER" ? "Under offer" : listingLabel[p.listing]}</span>
          <span className="rounded-full bg-white/95 px-3 py-1 text-sm font-medium text-ink">{propertyTypeLabel[p.type]}</span>
        </div>
      </div>
      <p className="mt-4 text-2xl font-extrabold text-ink tabular-nums">{formatPropertyPrice(p)}</p>
      <h3 className="mt-1 font-sans text-base font-semibold tracking-normal">
        <Link href={`/properties/${p.slug}`} className="underline-offset-4 outline-none group-hover:underline after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring">{p.title}</Link>
      </h3>
      <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground"><MapPinIcon className="size-3.5" aria-hidden />{placeLine(p)}{p.hideLocation ? " · exact location on request" : ""}</p>
      {facts.length ? (
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-sm text-foreground/80">
          {facts.map(({ icon: Icon, text }) => <li key={text} className="flex items-center gap-1.5"><Icon className="size-4 text-leaf" aria-hidden />{text}</li>)}
        </ul>
      ) : null}
    </article>
  );
}
