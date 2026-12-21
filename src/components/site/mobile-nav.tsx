"use client";

import Link from "next/link";
import { useState } from "react";
import { MenuIcon, PhoneIcon, SearchIcon } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/components/brand/logo";
import { WhatsAppIcon } from "@/components/brand/whatsapp-icon";
import { telHref, whatsappHref } from "@/lib/contact-links";
import type { Contact } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { useIsHere } from "@/components/site/nav-links";

export function MobileNav({ items, contact }: { items: { href: string; label: string }[]; contact: Contact }) {
  const [open, setOpen] = useState(false);
  const here = useIsHere();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className="-ml-2 inline-flex size-11 items-center justify-center rounded-lg text-brand hover:bg-secondary xl:hidden"
        aria-label="Open menu"
      >
        <MenuIcon className="size-6" />
      </SheetTrigger>
      <SheetContent side="left" className="flex w-80 max-w-[85vw] flex-col">
        <SheetHeader>
          <SheetTitle>
            <Logo tagline />
          </SheetTitle>
        </SheetHeader>
        <form action="/shop" role="search" className="relative px-4" onSubmit={() => setOpen(false)}>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-7 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input name="q" type="search" aria-label="Search the shop" placeholder="Search the shop" className="h-12 w-full rounded-full border border-input bg-muted/50 pr-4 pl-10 text-base outline-none focus-visible:border-ring focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-ring/30" />
        </form>
        <nav aria-label="Mobile" className="mt-2 flex flex-col gap-0.5 px-4">
          {items.map((item) => {
            const on = here(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={on ? "page" : undefined}
                className={cn("rounded-full px-4 py-2.5 text-lg font-semibold", on ? "bg-brand text-white" : "text-ink hover:bg-secondary")}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        {contact.whatsapp || contact.phone ? (
          <div className="mt-auto grid gap-2 border-t p-4">
            <p className="text-sm text-muted-foreground">Questions? We&apos;re a message away.</p>
            {contact.whatsapp ? (
              <a href={whatsappHref(contact.whatsapp)} target="_blank" rel="noopener" className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#1f8f4e] font-semibold text-white">
                <WhatsAppIcon className="size-5" /> Chat on WhatsApp
              </a>
            ) : null}
            {contact.phone ? (
              <a href={telHref(contact.phone)} className="flex h-12 items-center justify-center gap-2 rounded-full border font-semibold">
                <PhoneIcon className="size-4" aria-hidden /> Call {contact.phone}
              </a>
            ) : null}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
