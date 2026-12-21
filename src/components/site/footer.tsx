import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { CopyrightYear } from "@/components/site/copyright-year";
import { company } from "@/lib/company";
import { getCategories } from "@/lib/catalog";
import { getContact } from "@/lib/settings";
import { telHref, whatsappHref } from "@/lib/contact-links";
import { ShieldCheckIcon } from "lucide-react";

const links = [
  { title: "Property", items: [["/properties?listing=SALE", "For sale"], ["/properties?listing=RENT", "To rent"], ["/services", "Property services"]] },
  { title: "Help", items: [["/track", "Find my order"], ["/contact", "Contact us"], ["/contact?about=wholesale", "Wholesale orders"], ["/refunds", "Returns and refunds"]] },
  { title: "Company", items: [["/about", "About us"], ["/privacy", "Privacy"], ["/terms", "Terms"]] },
] as const;

export async function SiteFooter() {
  const [categories, contact] = await Promise.all([getCategories(), getContact()]);
  return (
    <footer className="mt-auto border-t-4 border-gold bg-brand-deep text-white print:hidden">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-14 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <Logo tone="light" tagline />
          <address className="mt-5 space-y-2 text-sm text-white/75 not-italic">
            {contact.address ? <p className="max-w-64">{contact.address}</p> : null}
            {contact.hours ? <p className="max-w-64">{contact.hours}</p> : null}
            {contact.phone ? <p><a className="hover:text-white hover:underline" href={telHref(contact.phone)}>{contact.phone}</a></p> : null}
            {contact.whatsapp ? <p><a className="hover:text-white hover:underline" href={whatsappHref(contact.whatsapp)} target="_blank" rel="noopener">WhatsApp {contact.whatsapp}</a></p> : null}
            {contact.email ? <p><a className="break-all hover:text-white" href={`mailto:${contact.email}`}>{contact.email}</a></p> : null}
          </address>
        </div>
        <FooterList title="Shop" items={[["/shop", "All products"], ...categories.map((c) => [`/shop?category=${c.slug}`, c.name] as const)]} />
        {links.map((l) => <FooterList key={l.title} title={l.title} items={l.items} />)}
      </div>
      <div className="border-t border-white/15">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-white/65 sm:flex-row sm:px-6">
          <p>© <CopyrightYear /> {company.legalName}, RC {company.rc}</p>
          <p className="flex items-center gap-1.5"><ShieldCheckIcon className="size-4 text-gold" aria-hidden /> Card payments are handled securely by Paystack</p>
        </div>
      </div>
    </footer>
  );
}

function FooterList({ title, items }: { title: string; items: readonly (readonly [string, string])[] }) {
  return (
    <div>
      <h2 className="font-heading text-lg font-bold text-gold italic">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm text-white/80">
        {items.map(([href, label]) => (
          <li key={href}><Link href={href} className="hover:text-white hover:underline">{label}</Link></li>
        ))}
      </ul>
    </div>
  );
}
