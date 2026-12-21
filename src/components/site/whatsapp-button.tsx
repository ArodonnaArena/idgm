import { WhatsAppIcon } from "@/components/brand/whatsapp-icon";
import { whatsappHref } from "@/lib/contact-links";
import { getContact } from "@/lib/settings";

/** A chat button in the corner of every public page, shown once a WhatsApp number is saved in settings.
 *  Pages with their own sticky bar at the bottom (data-sticky-buy) hide it on phones, where the bar is in the same spot. */
export async function WhatsAppButton() {
  const { whatsapp } = await getContact();
  if (!whatsapp) return null;
  return (
    <a
      href={whatsappHref(whatsapp, "Hello IDGM Universal, I have a question.")}
      target="_blank"
      rel="noopener"
      className="group fixed right-4 bottom-4 z-30 inline-flex h-14 items-center gap-2 rounded-full bg-[#1f8f4e] pr-5 pl-4 font-semibold text-white shadow-(--shadow-float) outline-none transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-[#187a42] focus-visible:ring-4 focus-visible:ring-ring/40 sm:right-6 sm:bottom-6 print:hidden in-[body:has([data-sticky-buy])]:max-lg:hidden"
    >
      <WhatsAppIcon className="size-6" />
      <span className="max-sm:sr-only">Chat with us</span>
      <span className="sr-only"> on WhatsApp (opens in a new tab)</span>
    </a>
  );
}
