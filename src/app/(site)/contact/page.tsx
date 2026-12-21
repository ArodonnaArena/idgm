import type { Metadata } from "next";
import { Suspense } from "react";
import { EnquiryForm } from "@/components/site/enquiry-form";
import { PageHeader } from "@/components/site/page-header";
import { WhatsAppIcon } from "@/components/brand/whatsapp-icon";
import { telHref, whatsappHref } from "@/lib/contact-links";
import { getCurrentUser } from "@/lib/session";
import { getContact } from "@/lib/settings";

export const metadata: Metadata = { title: "Contact", description: "Ask a question, request a wholesale price or talk to us about property." };

export default async function ContactPage({ searchParams }: PageProps<"/contact">) {
  const c = await getContact();
  const link = "underline-offset-4 hover:underline";
  const rows: { k: string; v: React.ReactNode }[] = [];
  if (c.phone) rows.push({ k: "Phone", v: <a href={telHref(c.phone)} className={link}>{c.phone}</a> });
  if (c.whatsapp) rows.push({ k: "WhatsApp", v: <a href={whatsappHref(c.whatsapp)} target="_blank" rel="noopener" className={link}>{c.whatsapp}</a> });
  if (c.email) rows.push({ k: "Email", v: <a href={`mailto:${c.email}`} className={`break-all ${link}`}>{c.email}</a> });
  if (c.address) rows.push({ k: "Address", v: c.address });
  if (c.hours) rows.push({ k: "Opening hours", v: c.hours });
  return (
    <>
    <PageHeader title="Contact us" lead="Ask a question, get a wholesale price, or talk to us about property." />
    <div className="mx-auto grid max-w-7xl gap-12 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
      <div>
        {c.whatsapp ? (
          <a href={whatsappHref(c.whatsapp)} target="_blank" rel="noopener" className="mb-8 flex items-center gap-4 rounded-xl bg-[#1f8f4e] p-5 text-white transition-colors hover:bg-[#187a42]">
            <WhatsAppIcon className="size-9 shrink-0" />
            <span><span className="block text-lg font-bold">Chat with us on WhatsApp</span><span className="text-white/85">The quickest way to reach us</span></span>
          </a>
        ) : null}
        <dl className="space-y-5">{rows.map((r) => <div key={r.k}><dt className="text-sm text-muted-foreground">{r.k}</dt><dd className="text-lg font-medium">{r.v}</dd></div>)}</dl>
      </div>
      <div className="rounded-xl border bg-card p-6 shadow-(--shadow-float) sm:p-8">
        <h2 className="mb-5 text-2xl font-bold">Send a message</h2>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-muted" />}><Form searchParams={searchParams} /></Suspense>
      </div>
    </div>
    </>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/contact">["searchParams"] }) {
  const [sp, user] = await Promise.all([searchParams, getCurrentUser()]);
  return <EnquiryForm kind={sp.about === "wholesale" ? "WHOLESALE" : "GENERAL"} initial={user ? { name: user.name, email: user.email, phone: user.phone ?? "" } : undefined} />;
}
