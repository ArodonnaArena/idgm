import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowRightIcon, MapPinIcon, PackageCheckIcon, StoreIcon, TruckIcon } from "lucide-react";
import { PageHeader } from "@/components/site/page-header";
import { SectionTitle } from "@/components/site/section-title";
import { stateLabel } from "@/lib/company";
import { formatKobo } from "@/lib/format";
import { getContact, getDelivery } from "@/lib/settings";

export const metadata: Metadata = { title: "Delivery", description: "Delivery prices and times for foodstuffs and kitchenware from IDGM Universal, to every state in Nigeria, or collect from our store." };

export default function DeliveryPage() {
  return (
    <>
      <PageHeader title="Delivery" lead="We deliver foodstuffs and kitchen essentials to all 36 states and the FCT. You can also collect your order from our store." />
      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h2 className="text-4xl font-extrabold text-brand uppercase italic">How delivery works</h2>
            {/* A real sequence, so the steps are numbered. */}
            <ol className="mt-6 space-y-5">
              {[
                ["Order online", "Add what you need to your cart and check out. The delivery price for your state is shown before you pay."],
                ["We pack your order", "Once your payment is confirmed, we get your foodstuffs and kitchen items ready to go."],
                ["Delivered to your door", "Our team brings it to the address you gave. Follow it any time with your order number."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-linear-to-b from-gold to-gold-deep font-heading text-xl font-extrabold text-brand-deep" aria-hidden>{i + 1}</span>
                  <span>
                    <span className="block font-heading text-2xl font-bold text-ink">{t}</span>
                    <span className="block text-ink/75">{d}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="relative aspect-[16/9] overflow-hidden rounded-2xl shadow-[0_14px_34px_-18px_rgb(1_53_17/0.6)] ring-4 ring-gold">
            <Image src="/images/delivery-truck.webp" alt="A white IDGM Universal delivery truck on the road" fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
          </div>
        </div>
        <Suspense fallback={<div className="mt-14 h-96 animate-pulse rounded-2xl bg-muted" />}>
          <Prices />
        </Suspense>
      </div>
    </>
  );
}

/** Read fresh: these are the prices customers are charged at checkout. */
async function Prices() {
  await connection();
  const [{ settings: s, rates }, contact] = await Promise.all([getDelivery(), getContact()]);
  return (
    <>
      <SectionTitle className="mt-16">Delivery Prices</SectionTitle>
      <div className="mt-9 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="h-fit overflow-hidden rounded-2xl ring-1 ring-border">
          <table className="w-full text-left">
            <caption className="sr-only">Delivery price and time by state</caption>
            <thead className="bg-brand font-heading text-lg text-white italic">
              <tr><th scope="col" className="px-5 py-3">Where</th><th scope="col" className="px-5 py-3">Price</th><th scope="col" className="px-5 py-3">Usually takes</th></tr>
            </thead>
            <tbody className="divide-y">
              {rates.map((r) => (
                <tr key={r.state} className="even:bg-muted/60">
                  <th scope="row" className="px-5 py-3 font-semibold">{stateLabel(r.state)}</th>
                  <td className="px-5 py-3 tabular-nums">{r.feeKobo ? formatKobo(r.feeKobo) : "Free"}</td>
                  <td className="px-5 py-3 text-ink/75">{r.eta}</td>
                </tr>
              ))}
              <tr className="bg-accent/60">
                <th scope="row" className="px-5 py-3 font-semibold">{rates.length ? "Every other state" : "Anywhere in Nigeria"}</th>
                <td className="px-5 py-3 tabular-nums">{formatKobo(s.otherFeeKobo)}</td>
                <td className="px-5 py-3 text-ink/75">{s.otherEta}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ul className="space-y-5">
          <li className="flex gap-4 rounded-2xl bg-secondary p-5">
            <PackageCheckIcon className="size-8 shrink-0 text-brand" aria-hidden />
            <span><span className="block font-heading text-xl font-bold text-ink">Heavy orders</span><span className="text-ink/75">Each price covers the first {s.includedKg} kg. Every extra kilogram adds {formatKobo(s.extraKgKobo)}. Your exact price is worked out at checkout.</span></span>
          </li>
          {s.freeOverKobo > 0 ? (
            <li className="flex gap-4 rounded-2xl bg-accent p-5">
              <TruckIcon className="size-8 shrink-0 text-gold-deep" aria-hidden />
              <span><span className="block font-heading text-xl font-bold text-ink">Free delivery</span><span className="text-ink/75">On orders of {formatKobo(s.freeOverKobo)} or more.</span></span>
            </li>
          ) : null}
          {s.pickup ? (
            <li className="flex gap-4 rounded-2xl bg-secondary p-5">
              <StoreIcon className="size-8 shrink-0 text-brand" aria-hidden />
              <span>
                <span className="block font-heading text-xl font-bold text-ink">Collect it yourself, free</span>
                <span className="text-ink/75">{s.pickupNote}</span>
                {contact.address ? <span className="mt-2 flex items-start gap-1.5 text-sm font-medium"><MapPinIcon className="mt-0.5 size-4 shrink-0 text-berry" aria-hidden />{contact.address}</span> : null}
              </span>
            </li>
          ) : null}
        </ul>
      </div>
      <div className="mt-12 flex flex-wrap justify-center gap-4">
        <Link href="/shop" className="btn-gold h-13 px-8 text-xl">Start Shopping <ArrowRightIcon className="size-5" aria-hidden /></Link>
        <Link href="/track" className="btn-green h-13 px-8 text-xl">Find My Order</Link>
      </div>
    </>
  );
}
