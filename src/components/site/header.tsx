import Link from "next/link";
import { Suspense } from "react";
import { PhoneIcon, SearchIcon, TruckIcon } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { WhatsAppIcon } from "@/components/brand/whatsapp-icon";
import { CartLink } from "@/components/shop/cart-link";
import { MobileNav } from "@/components/site/mobile-nav";
import { NavLinks, NavLinksFallback } from "@/components/site/nav-links";
import { UserMenu, UserMenuSkeleton } from "@/components/site/user-menu";
import { telHref, whatsappHref } from "@/lib/contact-links";
import { getContact } from "@/lib/settings";

export const navItems = [
  { href: "/", label: "Home" },
  { href: "/shop?category=agriculture", label: "Foodstuffs" },
  { href: "/shop?category=kitchenware", label: "Kitchen Solutions" },
  { href: "/properties", label: "Property" },
  { href: "/delivery", label: "Delivery" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact Us" },
];

export async function SiteHeader() {
  const contact = await getContact();
  return (
    <>
      {/* The green strip above the header, with the company's promise on each side. */}
      <div className="bg-brand text-white print:hidden">
        <div className="mx-auto flex h-10 max-w-7xl items-center 2xl:max-w-[100rem] justify-between gap-4 px-4 text-[13.5px] sm:px-6">
          <p className="flex items-center gap-2.5 truncate font-medium">
            <TruckIcon className="size-5 shrink-0 text-gold" aria-hidden />
            <span className="truncate">Quality Products. Competitive Prices. Reliable Delivery.</span>
          </p>
          <div className="flex shrink-0 items-center gap-4">
            <p className="hidden border-l-2 border-gold pl-4 font-medium italic lg:block">Your Satisfaction, Our Priority</p>
            {contact.whatsapp ? (
              <a href={whatsappHref(contact.whatsapp)} target="_blank" rel="noopener" className="flex items-center gap-1.5 text-white/90 hover:text-white hover:underline">
                <WhatsAppIcon className="size-4" /> <span className="max-md:sr-only">{contact.whatsapp}</span><span className="md:hidden">WhatsApp</span>
              </a>
            ) : contact.phone ? (
              <a href={telHref(contact.phone)} className="flex items-center gap-1.5 text-white/90 hover:text-white hover:underline">
                <PhoneIcon className="size-3.5" aria-hidden /> {contact.phone}
              </a>
            ) : null}
          </div>
        </div>
      </div>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-white/95 shadow-[0_6px_18px_-14px_rgb(1_53_17/0.5)] backdrop-blur supports-[backdrop-filter]:bg-white/90 print:hidden">
        <div className="mx-auto flex h-(--header-h) max-w-7xl items-center gap-1 px-4 sm:gap-2 2xl:max-w-[100rem] sm:px-6">
          <Suspense fallback={<span className="-ml-2 size-11 xl:hidden" aria-hidden />}>
            <MobileNav items={[...navItems, { href: "/track", label: "Find my order" }]} contact={contact} />
          </Suspense>
          <Link href="/" aria-label="IDGM Universal home" className="shrink-0 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Logo tagline className="max-[400px]:[&>span:last-child>span:first-child]:text-[1.2rem] xl:[&>span:last-child>span:last-child]:hidden 2xl:[&>span:last-child>span:last-child]:block" />
          </Link>
          <span className="mx-2 hidden h-11 w-0.5 shrink-0 rounded-full bg-gold xl:block" aria-hidden />
          <Suspense fallback={<NavLinksFallback items={navItems} />}>
            <NavLinks items={navItems} />
          </Suspense>
          <div className="ml-auto flex items-center gap-0.5">
            <Link href="/shop?focus=search" aria-label="Search the shop" className="inline-flex size-10 items-center justify-center rounded-full text-brand hover:bg-secondary xl:max-2xl:hidden">
              <SearchIcon className="size-5" aria-hidden />
            </Link>
            <Suspense fallback={<UserMenuSkeleton />}>
              <UserMenu />
            </Suspense>
            <CartLink />
            <Link href="/shop" className="btn-gold ml-1.5 hidden h-11 px-5 text-base whitespace-nowrap sm:inline-flex">Shop Online</Link>
          </div>
        </div>
      </header>
    </>
  );
}
