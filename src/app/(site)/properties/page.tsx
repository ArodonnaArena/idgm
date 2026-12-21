import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PropertyCard } from "@/components/property/property-card";
import { AutoSubmitForm } from "@/components/site/auto-submit-form";
import { PageHeader } from "@/components/site/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { getProperties, getPropertyStates } from "@/lib/catalog";
import { stateLabel } from "@/lib/company";
import { propertyTypeLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Property", description: "Homes, land and commercial property to buy or rent, with IDGM Universal." };

export default function PropertiesPage({ searchParams }: PageProps<"/properties">) {
  return (
    <>
      <PageHeader title="Property" lead="Homes, land and shops to buy or rent. We share the full address when you book a viewing." />
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-xl bg-muted" />}><Results searchParams={searchParams} /></Suspense>
      </div>
    </>
  );
}

const types = ["HOUSE", "APARTMENT", "LAND", "COMMERCIAL"] as const;
const field = "h-11 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30";

async function Results({ searchParams }: { searchParams: PageProps<"/properties">["searchParams"] }) {
  const [sp, places] = await Promise.all([searchParams, getPropertyStates()]);
  const listing = sp.listing === "SALE" || sp.listing === "RENT" ? sp.listing : undefined;
  const type = types.find((t) => t === sp.type);
  const state = places.find((s) => s === sp.state);
  const items = await getProperties({ listing, type, state });
  const href = (l?: string) => {
    const q = new URLSearchParams({ ...(l && { listing: l }), ...(type && { type }), ...(state && { state }) }).toString();
    return q ? `/properties?${q}` : "/properties";
  };
  return (
    <>
      <div className="mt-6 mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-b pb-6">
        <nav aria-label="Buy or rent" className="flex gap-2">
          {([[undefined, "All"], ["SALE", "For sale"], ["RENT", "To rent"]] as const).map(([v, l]) => (
            <Link key={l} href={href(v)} aria-current={listing === v ? "page" : undefined} className={cn("inline-flex h-11 items-center rounded-full border px-5 font-medium transition-colors", listing === v ? "border-ink bg-ink text-white" : "hover:border-foreground/30 hover:bg-muted")}>{l}</Link>
          ))}
        </nav>
        <AutoSubmitForm action="/properties" key={`${type}${state}${listing}`} className="flex flex-wrap gap-3">
          {listing ? <input type="hidden" name="listing" value={listing} /> : null}
          <select name="type" defaultValue={type ?? ""} aria-label="Type of property" className={field}><option value="">Any type</option>{types.map((t) => <option key={t} value={t}>{propertyTypeLabel[t]}</option>)}</select>
          {places.length > 1 ? <select name="state" defaultValue={state ?? ""} aria-label="State" className={field}><option value="">Any state</option>{places.map((s) => <option key={s} value={s}>{stateLabel(s)}</option>)}</select> : null}
          <Button type="submit" size="lg" variant="outline">Show results</Button>
        </AutoSubmitForm>
      </div>
      {items.length ? (
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{items.map((p) => <li key={p.id}><PropertyCard p={p} /></li>)}</ul>
      ) : (
        <div className="rounded-xl border border-dashed bg-muted/50 px-6 py-16 text-center">
          <p className="text-lg font-semibold">{listing || type || state ? "Nothing matches that right now" : "No property is listed right now"}</p>
          <p className="mt-1 text-muted-foreground">Tell us what you&apos;re looking for and we&apos;ll get in touch when we have it.</p>
          <Link href="/contact" className={buttonVariants({ className: "mt-5" })}>Tell us what you need</Link>
        </div>
      )}
    </>
  );
}
