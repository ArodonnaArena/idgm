import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, CookingPotIcon, KeyRoundIcon, ShoppingCartIcon, TruckIcon, WheatIcon } from "lucide-react";
import { PropertyCard } from "@/components/property/property-card";
import { ProductGrid } from "@/components/shop/product-card";
import { Promises } from "@/components/site/promises";
import { SectionTitle } from "@/components/site/section-title";
import { getFeaturedProducts, getProperties } from "@/lib/catalog";

/* The home page follows the reference design in References/: a green hero beside the shop-front photo,
   the two product categories, a delivery band with the company van, four promises, and a closing call
   to shop. The shop's featured products and the property listings sit between them. */

const features = [
  { icon: ShoppingCartIcon, lines: ["Wide Range", "of Quality", "Foodstuffs"] },
  { icon: CookingPotIcon, lines: ["Quality", "Kitchen", "Solutions"] },
  { icon: TruckIcon, lines: ["Fast and", "Reliable", "Delivery"] },
];

const categories = [
  { title: "Foodstuffs", icon: WheatIcon, image: "/images/category-foodstuffs.webp", alt: "Bags of rice and flour, beans, pasta and a bottle of cooking oil", href: "/shop?category=agriculture", cta: "Shop Foodstuffs" },
  { title: "Kitchen Solutions", icon: CookingPotIcon, image: "/images/category-kitchen.webp", alt: "Stainless steel pots, a frying pan, utensils, colourful food containers and a blender", href: "/shop?category=kitchenware", cta: "Shop Kitchen Solutions" },
];

export default async function HomePage() {
  const [products, properties] = await Promise.all([getFeaturedProducts(), getProperties({ take: 3 })]);
  return (
    <>
      <Hero />

      <section aria-labelledby="categories" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <SectionTitle id="categories">Our Product Categories</SectionTitle>
        <ul className="mt-9 grid gap-6 md:grid-cols-2 lg:gap-8">
          {categories.map((c) => (
            <li key={c.href}>
              <Link href={c.href} className="group block overflow-hidden rounded-2xl bg-white shadow-[0_14px_34px_-18px_rgb(1_53_17/0.55)] ring-1 ring-brand/10 outline-none focus-visible:ring-4 focus-visible:ring-gold">
                <span className="flex items-center gap-3 bg-linear-to-r from-brand to-[#0b7f2a] px-5 py-3 text-white sm:px-6">
                  <c.icon className="size-8 stroke-[1.75]" aria-hidden />
                  <span className="font-heading text-2xl font-extrabold tracking-wide uppercase italic sm:text-3xl">{c.title}</span>
                </span>
                <span className="relative block aspect-[7/3]">
                  <Image src={c.image} alt={c.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  <span className="btn-green absolute bottom-4 left-1/2 h-11 -translate-x-1/2 text-base whitespace-nowrap group-hover:brightness-110 sm:text-lg">
                    {c.cta} <ArrowRightIcon className="size-5" aria-hidden />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {products.length ? (
        <section aria-labelledby="popular" className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
          <SectionTitle id="popular">Popular in the Shop</SectionTitle>
          <div className="mt-9"><ProductGrid items={products} /></div>
          <p className="mt-10 text-center">
            <Link href="/shop" className="btn-green h-12 px-8">See all products <ArrowRightIcon className="size-5" aria-hidden /></Link>
          </p>
        </section>
      ) : null}

      <DeliveryBand />

      <section aria-label="Our promise" className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <Promises />
      </section>

      <section aria-labelledby="property" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <SectionTitle id="property">Property to Buy or Rent</SectionTitle>
        <ul className="mt-9 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((p) => <li key={p.id}><PropertyCard p={p} /></li>)}
          {properties.length < 3 ? (
            <li className={properties.length === 1 ? "lg:col-span-2" : undefined}>
              <Link href="/contact?about=property" className="group flex h-full min-h-72 flex-col justify-between rounded-2xl border-2 border-dashed border-gold bg-accent/40 p-7 outline-none transition-colors hover:bg-accent focus-visible:ring-4 focus-visible:ring-gold/50">
                <KeyRoundIcon className="size-10 text-berry" aria-hidden />
                <div>
                  <h3 className="text-3xl font-extrabold text-brand italic">Selling or letting a property?</h3>
                  <p className="mt-2 max-w-sm text-ink/80">We list it, arrange viewings and find you a buyer or tenant. After that, we can look after the building too.</p>
                  <p className="mt-5 flex items-center gap-2 font-heading text-xl font-bold text-brand">Talk to us about your property <ArrowRightIcon className="size-5 transition-transform group-hover:translate-x-1" aria-hidden /></p>
                </div>
              </Link>
            </li>
          ) : null}
        </ul>
      </section>

      <ClosingBand />
    </>
  );
}

/** Green on the left with the headline, the shop-front photo on the right, a gold stripe between them. */
function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-brand-deep text-white">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(110%_95%_at_18%_25%,#0b7a2c_0%,#045a22_42%,#013511_100%)]" aria-hidden />
      {/* Photo: full width on phones, the right half on wide screens, cut on a slant like the reference. */}
      <div className="relative aspect-[16/11] sm:aspect-[16/9] lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[54%]">
        <div className="absolute inset-0 hidden bg-linear-to-b from-gold to-gold-deep [clip-path:polygon(9%_0,100%_0,100%_100%,0_100%)] lg:block" aria-hidden />
        <div className="absolute inset-0 lg:left-4 lg:[clip-path:polygon(9.5%_0,100%_0,100%_100%,0.5%_100%)]">
          <Image src="/images/storefront.webp" alt="The IDGM Universal food store: a green shop front with bags of rice and flour stacked on racks outside" fill priority sizes="(min-width: 1024px) 54vw, 100vw" className="object-cover object-top lg:object-[50%_35%]" />
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:min-h-[600px] lg:py-14">
        <div className="max-w-xl lg:w-[47%] lg:max-w-none">
          <h1 className="font-heading">
            <span className="block text-[2.6rem] leading-none font-extrabold tracking-tight uppercase sm:text-6xl lg:text-[3.6rem] xl:text-[4rem]">IDGM Universal Ltd.</span>
            <span className="mt-4 block text-[1.9rem] leading-tight font-bold italic sm:text-4xl xl:text-[2.6rem]">Your One-Stop Shop for</span>
            <span className="block text-[2.2rem] leading-[1.02] font-extrabold text-gold italic drop-shadow-[0_2px_0_rgb(0_0_0/0.25)] sm:text-5xl xl:text-[3.3rem]">Quality Foodstuffs &amp; Kitchen Solutions</span>
          </h1>
          <span className="mt-6 block h-0.5 w-full max-w-lg bg-linear-to-r from-gold via-gold to-transparent" aria-hidden />
          <p className="mt-4 font-heading text-xl font-semibold italic sm:text-2xl">Quality Products. Competitive Prices. Reliable Delivery.</p>
          <ul className="mt-7 grid max-w-lg grid-cols-3 divide-x-2 divide-gold/80">
            {features.map(({ icon: Icon, lines }) => (
              <li key={lines.join(" ")} className="flex flex-col items-center px-2 text-center">
                <span className="grid size-14 place-items-center rounded-full bg-linear-to-b from-gold to-gold-deep text-brand-deep shadow-[0_6px_14px_-6px_rgb(0_0_0/0.6)] sm:size-16">
                  <Icon className="size-7 sm:size-8" aria-hidden />
                </span>
                <span className="mt-2.5 text-[15px] leading-tight font-semibold sm:text-base">{lines[0]}<br />{lines[1]}<br />{lines[2]}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex max-w-lg justify-center">
            <Link href="/shop" className="btn-gold h-14 px-10 text-2xl font-extrabold tracking-wide uppercase">
              Shop Now <ArrowRightIcon className="size-6 stroke-[2.5]" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The van photo on the left, the delivery promise on green on the right. */
function DeliveryBand() {
  return (
    <section aria-labelledby="delivery" className="relative isolate mt-16 overflow-hidden bg-brand text-white">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(90%_120%_at_85%_50%,#0e8a32_0%,#03661f_45%,#014216_100%)]" aria-hidden />
      <div className="relative aspect-[16/8] lg:absolute lg:inset-y-0 lg:left-0 lg:aspect-auto lg:w-[44%]">
        <div className="absolute inset-0 hidden bg-linear-to-b from-gold to-gold-deep [clip-path:polygon(0_0,100%_0,88%_100%,0_100%)] lg:block" aria-hidden />
        <div className="absolute inset-0 lg:right-4 lg:[clip-path:polygon(0_0,99.5%_0,87.5%_100%,0_100%)]">
          <Image src="/images/delivery-truck.webp" alt="A white IDGM Universal delivery truck on the road" fill sizes="(min-width: 1024px) 44vw, 100vw" className="object-cover" />
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 lg:min-h-[260px] lg:flex-row lg:items-center lg:justify-end lg:gap-10 lg:py-8">
        <div className="lg:w-[40%]">
          <h2 id="delivery" className="font-heading text-[2.4rem] leading-[0.95] font-extrabold uppercase italic sm:text-5xl">
            We Deliver to <span className="block text-gold">Your Doorstep</span>
          </h2>
          <p className="mt-3 text-lg font-medium italic text-white/95">Get your foodstuffs and kitchen essentials conveniently delivered to your location.</p>
        </div>
        <Link href="/delivery" className="btn-gold h-12 w-fit shrink-0 px-7">Learn More <ArrowRightIcon className="size-5" aria-hidden /></Link>
      </div>
    </section>
  );
}

/** The closing line in brush script, with a way to start shopping or ask for a wholesale price. */
function ClosingBand() {
  return (
    <section data-flush className="relative isolate overflow-hidden bg-brand-deep text-white">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(70%_140%_at_30%_50%,#065f25_0%,#013511_75%)]" aria-hidden />
      <Leaves />
      <div className="mx-auto flex max-w-7xl flex-col items-start gap-7 px-4 py-14 sm:px-6 md:flex-row md:items-center md:justify-between md:py-16">
        <div>
          <p className="font-script text-[2.9rem] leading-tight sm:text-6xl lg:text-7xl">Shop Smart. Live Better.</p>
          <p className="mt-2 text-white/80">
            Buying for a shop, school or kitchen?{" "}
            <Link href="/contact?about=wholesale" className="font-semibold text-gold underline underline-offset-4 hover:text-white">Ask for a wholesale price</Link>
          </p>
        </div>
        <Link href="/shop" className="btn-gold h-14 shrink-0 px-8 text-2xl">Shop Online Today <ArrowRightIcon className="size-6" aria-hidden /></Link>
      </div>
    </section>
  );
}

/** Two broad leaves in the bottom-right corner, standing in for the foliage in the reference. */
function Leaves() {
  return (
    <svg viewBox="0 0 200 200" className="pointer-events-none absolute -right-6 -bottom-10 -z-10 h-64 w-64 text-leaf opacity-80 md:h-80 md:w-80" aria-hidden>
      <path fill="currentColor" d="M190 190C120 185 70 150 60 90 55 60 70 30 95 10c20 40 70 60 85 110 6 25 6 50 10 70Z" />
      <path fill="#0d6e27" d="M200 200c-50-20-95-15-140 10 15-55 60-90 115-85 15 25 20 50 25 75Z" />
      <path fill="none" stroke="#0a4f1c" strokeWidth="2.5" d="M95 12c25 55 60 110 95 178" />
    </svg>
  );
}
