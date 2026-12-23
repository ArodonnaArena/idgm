import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckIcon } from "lucide-react";
import { PropertyPhoto, placeLine, propertyFacts } from "@/components/property/property-card";
import { Gallery } from "@/components/shop/gallery";
import { EnquiryForm } from "@/components/site/enquiry-form";
import { Breadcrumbs } from "@/components/site/page-header";
import { WhatsAppIcon } from "@/components/brand/whatsapp-icon";
import { whatsappHref } from "@/lib/contact-links";
import { getContact } from "@/lib/settings";
import { getProperty } from "@/lib/catalog";
import { formatPropertyPrice, listingLabel } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/properties/[slug]">): Promise<Metadata> {
  const p = await getProperty((await params).slug);
  if (!p) return { title: "Property not found" };
  return { title: p.title, description: `${formatPropertyPrice(p)}. ${propertyFacts(p)}, ${placeLine(p)}.`, openGraph: p.images[0] ? { images: [p.images[0].url] } : undefined };
}

export default async function PropertyPage({ params }: PageProps<"/properties/[slug]">) {
  const [p, contact] = await Promise.all([params.then((x) => getProperty(x.slug)), getContact()]);
  if (!p) notFound();
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/properties", label: "Property" }, { href: `/properties?listing=${p.listing}`, label: listingLabel[p.listing] }]} current={p.title} />
      <div className="mt-5 grid gap-10 lg:grid-cols-[1.6fr_1fr] lg:gap-14">
        <div className="min-w-0">
          {p.images.length ? <Gallery images={p.images.map((i) => i.url)} name={p.title} shape="aspect-[4/3]" /> : <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-muted"><PropertyPhoto alt="" sizes="1px" /></div>}
          <h1 className="mt-7 text-3xl font-extrabold text-ink sm:text-[2.6rem] sm:leading-tight">{p.title}</h1>
          <p className="mt-1 text-lg text-muted-foreground">{placeLine(p, true)}</p>
          {p.hideLocation ? <p className="mt-1 text-sm text-muted-foreground">To protect the owner, we give the exact location when you book a viewing.</p> : null}
          <p className="mt-4 text-3xl font-extrabold text-ink tabular-nums">{formatPropertyPrice(p)}</p>
          <p className="mt-2 font-medium">{propertyFacts(p)}</p>
          {p.status === "UNDER_OFFER" ? <p className="mt-4 w-fit rounded-md bg-accent px-3 py-1.5 font-medium text-accent-foreground">Under offer. You can still ask to be next in line.</p> : null}
          {p.description ? <div className="mt-7 border-t pt-6 leading-7 whitespace-pre-line">{p.description}</div> : null}
          {p.features.length ? (
            <>
              <h2 className="mt-8 text-xl font-bold">Features</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">{p.features.map((f) => <li key={f} className="flex gap-2"><CheckIcon className="mt-0.5 size-5 shrink-0 text-leaf" /> {f}</li>)}</ul>
            </>
          ) : null}
        </div>
        <aside className="h-fit rounded-xl border bg-card p-6 shadow-(--shadow-float) lg:sticky lg:top-24">
          <h2 className="text-xl font-bold">Book a viewing</h2>
          <p className="mt-1 mb-5 text-sm text-muted-foreground">Send us a message and we&apos;ll arrange a time. Don&apos;t pay anyone for a property you haven&apos;t seen.</p>
          <EnquiryForm property={{ id: p.id, title: p.title }} />
          {contact.whatsapp ? (
            <a href={whatsappHref(contact.whatsapp, `Hello, I'd like to view ${p.title} (${placeLine(p)}).`)} target="_blank" rel="noopener" className="mt-4 flex h-12 items-center justify-center gap-2 rounded-lg border font-semibold text-ink transition-colors hover:bg-muted">
              <WhatsAppIcon className="size-5 text-[#1f8f4e]" /> Or ask on WhatsApp
            </a>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
