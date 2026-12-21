import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeader } from "@/components/site/page-header";
import { company } from "@/lib/company";

export const metadata: Metadata = { title: "About", description: `${company.legalName} is a registered Nigerian company trading in farm produce, kitchenware and property.` };

export default function AboutPage() {
  const facts = [["Registered name", company.legalName], ["Registration number", `RC ${company.rc}`], ["Registered", company.registered], ["Directors", company.directors.join(", ")], ["Business", company.activities]];
  return (
    <>
    <PageHeader title={`About ${company.name}`} />
    <div className="mx-auto grid max-w-7xl gap-12 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-16">
      <div>
        <p className="text-xl leading-8 text-ink">We sell the things a household runs on: food from the farm, tools for the kitchen, and the home itself.</p>
        <p className="mt-4 leading-7 text-muted-foreground">You can order produce and kitchenware here for delivery or collection, ask for a wholesale price, or view property that we&apos;re selling or letting. If you can&apos;t find what you need, <Link href="/contact" className="font-medium text-primary underline underline-offset-4">tell us</Link>.</p>
        <h2 className="mt-10 text-2xl font-bold">Company details</h2>
        <dl className="mt-4 divide-y border-y">{facts.map(([k, v]) => <div key={k} className="grid gap-1 py-3 sm:grid-cols-[11rem_1fr]"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
      </div>
      <div className="relative aspect-square overflow-hidden rounded-xl lg:sticky lg:top-24"><Image src="/images/kitchen.webp" alt="Polished cutlery on a wooden board" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" /></div>
    </div>
    </>
  );
}
