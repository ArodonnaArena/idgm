import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { WhatsAppButton } from "@/components/site/whatsapp-button";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1 not-has-[[data-flush]]:pb-20">{children}</main>
      <SiteFooter />
      <WhatsAppButton />
    </>
  );
}
