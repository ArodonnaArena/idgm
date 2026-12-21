import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RotateCcwIcon, ShieldCheckIcon, TruckIcon } from "lucide-react";
import { WhatsAppIcon } from "@/components/brand/whatsapp-icon";
import { AddToCart } from "@/components/shop/add-to-cart";
import { StickyBuy } from "@/components/shop/sticky-buy";
import { Breadcrumbs } from "@/components/site/page-header";
import { Gallery } from "@/components/shop/gallery";
import { Price, ProductGrid, ProductPhoto, savingPercent } from "@/components/shop/product-card";
import { buttonVariants } from "@/components/ui/button";
import { appUrl } from "@/lib/app-url";
import { getProduct } from "@/lib/catalog";
import { formatDate, formatKobo } from "@/lib/format";
import { whatsappHref } from "@/lib/contact-links";
import { getContact } from "@/lib/settings";

export async function generateMetadata({ params }: PageProps<"/shop/[slug]">): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Product not found" };
  return { title: p.name, description: p.description.slice(0, 160) || undefined, openGraph: p.images[0] ? { images: [p.images[0].url] } : undefined };
}

export default async function ProductPage({ params }: PageProps<"/shop/[slug]">) {
  const [p, contact] = await Promise.all([params.then((x) => getProduct(x.slug)), getContact()]);
  if (!p) notFound();
  const save = savingPercent(p.price);
  const abs = (u: string) => new URL(u, appUrl).toString();
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, description: p.description, image: p.images.map((i) => abs(i.url)),
    offers: { "@type": "Offer", priceCurrency: "NGN", price: (p.price.kobo / 100).toFixed(2), url: `${appUrl}/shop/${p.slug}`, availability: `https://schema.org/${p.stock > 0 ? "InStock" : "OutOfStock"}` },
  };
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 max-lg:pb-24 sm:px-6 md:py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/shop", label: "Shop" }, { href: `/shop?category=${p.category.slug}`, label: p.category.name }]} current={p.name} />
      <div className="mt-5 grid gap-10 lg:grid-cols-2 lg:gap-16">
        {p.images.length ? <Gallery images={p.images.map((i) => i.url)} name={p.name} /> : <div className="relative aspect-square overflow-hidden rounded-lg bg-muted"><ProductPhoto src={null} alt="" sizes="1px" /></div>}
        <div className="lg:pt-2">
          <h1 className="text-3xl leading-tight font-extrabold text-ink sm:text-[2.6rem]">{p.name}</h1>
          {p.unit ? <p className="mt-1 text-lg text-muted-foreground">{p.unit}</p> : null}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Price price={p.price} className="text-3xl text-ink" />
            {save > 0 && p.price.wasKobo ? <span className="rounded-full bg-gold px-3 py-1 text-sm font-bold text-ink tabular-nums">You save {formatKobo(p.price.wasKobo - p.price.kobo)}</span> : null}
          </div>
          {p.price.wasKobo && p.saleEndsAt ? <p className="mt-1 text-sm text-muted-foreground">Sale ends {formatDate(p.saleEndsAt)}</p> : null}
          <p className={`mt-4 flex items-center gap-2 font-medium ${p.stock <= 0 ? "text-destructive" : p.stock <= p.lowStockAt ? "text-clay" : "text-success"}`}>
            <span className="size-2.5 rounded-full bg-current" aria-hidden />
            {p.stock <= 0 ? "Sold out" : p.stock <= p.lowStockAt ? `Only ${p.stock} left` : "In stock, ready to send"}
          </p>
          <div className="mt-5">
            {p.stock > 0 ? <AddToCart id={p.id} name={p.name} stock={p.stock} /> : <Link href="/contact" className={buttonVariants({ size: "lg", variant: "outline" })}>Ask when it&apos;s back</Link>}
          </div>
          {p.description ? <div className="mt-8 border-t pt-6 leading-7 whitespace-pre-line">{p.description}</div> : null}
          <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Product code</dt><dd>{p.sku}</dd>
            {p.weightGrams ? <><dt className="text-muted-foreground">Weight</dt><dd>{p.weightGrams >= 1000 ? `${p.weightGrams / 1000} kg` : `${p.weightGrams} g`}</dd></> : null}
          </dl>
          <ul className="mt-7 divide-y rounded-xl border text-sm">
            <li className="flex gap-3 p-4"><TruckIcon className="mt-0.5 size-5 shrink-0 text-leaf" aria-hidden /><span><span className="font-semibold">Delivery to all 36 states and the FCT.</span> <span className="text-muted-foreground">You see the delivery price at checkout, before you pay.</span></span></li>
            <li className="flex gap-3 p-4"><ShieldCheckIcon className="mt-0.5 size-5 shrink-0 text-leaf" aria-hidden /><span><span className="font-semibold">Secure payment.</span> <span className="text-muted-foreground">By card through Paystack, or by bank transfer.</span></span></li>
            <li className="flex gap-3 p-4"><RotateCcwIcon className="mt-0.5 size-5 shrink-0 text-leaf" aria-hidden /><span><span className="font-semibold">Something wrong with it?</span> <Link href="/refunds" className="text-primary underline underline-offset-4">Read our returns policy</Link></span></li>
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-secondary p-4 text-sm">
            <p>Buying in bulk? <Link href="/contact?about=wholesale" className="font-semibold text-primary underline underline-offset-4">Ask for a wholesale price</Link></p>
            {contact.whatsapp ? <a href={whatsappHref(contact.whatsapp, `Hello, I have a question about ${p.name} (${p.sku}).`)} target="_blank" rel="noopener" className="flex items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline"><WhatsAppIcon className="size-4" /> Ask about this product</a> : null}
          </div>
        </div>
      </div>
      {p.more.length ? <section className="mt-20 border-t pt-12"><h2 className="mb-7 text-3xl font-extrabold text-ink">More in {p.category.name}</h2><ProductGrid items={p.more} /></section> : null}
      {p.stock > 0 ? <StickyBuy id={p.id} name={p.name} stock={p.stock} price={formatKobo(p.price.kobo)} /> : null}
    </div>
  );
}
