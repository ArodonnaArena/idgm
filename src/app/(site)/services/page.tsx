import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/site/page-header";

export const metadata: Metadata = { title: "Services", description: "Wholesale supply, property sales and letting, development and facility management." };

const groups = [
  {
    title: "Supply", image: "/images/farm.webp", alt: "Rice in a bowl and jute sacks",
    items: [["Farm produce", "Rice and other agricultural products, by the bag for homes or in bulk for shops, schools and caterers."], ["Kitchenware", "Cutlery and kitchen utensils for homes, restaurants and events."]],
    cta: { href: "/contact?about=wholesale", label: "Ask for a wholesale price" },
  },
  {
    title: "Property", image: "/images/home.webp", alt: "A key held above a model house",
    items: [["Buying and selling", "We list homes, land and commercial property, arrange viewings and act as broker between buyer and seller."], ["Letting", "We find tenants for owners, and homes and shops for people who want to rent."], ["Development", "We develop property, from the land to the finished building."], ["Facility management", "We look after buildings for their owners once people have moved in."]],
    cta: { href: "/contact", label: "Talk to us about property" },
  },
];

export default function ServicesPage() {
  return (
    <>
    <PageHeader title="Services" lead="Wholesale supply for shops, schools and caterers, and property from the land to the keys." />
    <div className="mx-auto max-w-7xl px-4 pb-4 sm:px-6">
      {groups.map((g) => (
        <section key={g.title} className="grid gap-8 border-t py-12 first:border-t-0 md:grid-cols-[1fr_1.6fr] lg:gap-16">
          <div>
            <h2 className="text-3xl font-extrabold text-ink">{g.title}</h2>
            <div className="relative mt-5 aspect-[4/3] overflow-hidden rounded-xl"><Image src={g.image} alt={g.alt} fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" /></div>
          </div>
          <div>
            <dl className="space-y-7">{g.items.map(([t, d]) => <div key={t}><dt className="text-xl font-semibold">{t}</dt><dd className="mt-1 max-w-xl leading-7 text-muted-foreground">{d}</dd></div>)}</dl>
            <Link href={g.cta.href} className={buttonVariants({ size: "lg", className: "mt-8" })}>{g.cta.label}</Link>
          </div>
        </section>
      ))}
    </div>
    </>
  );
}
