import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed, Kaushan_Script } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { appUrl } from "@/lib/app-url";
import { company } from "@/lib/company";
import "./globals.css";

// The shop-sign look: Barlow for reading, Barlow Condensed (often italic) for headings and buttons,
// and one brush script for the "Shop Smart. Live Better." line.
const barlow = Barlow({ variable: "--font-barlow", subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], style: ["normal", "italic"] });
const barlowCondensed = Barlow_Condensed({ variable: "--font-barlow-condensed", subsets: ["latin", "latin-ext"], weight: ["600", "700", "800"], style: ["normal", "italic"] });
const script = Kaushan_Script({ variable: "--font-kaushan", subsets: ["latin"], weight: "400" });

const description = "Farm produce and kitchenware delivered across Nigeria, and property to buy or rent, from IDGM Universal Limited.";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: { default: "IDGM Universal: farm produce, kitchenware and property", template: `%s · ${company.name}` },
  description,
  applicationName: company.name,
  openGraph: { type: "website", siteName: company.name, locale: "en_NG", images: ["/images/storefront.webp"] },
};

export const viewport: Viewport = { themeColor: "#005818" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${barlow.variable} ${barlowCondensed.variable} ${script.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <a href="#main" className="sr-only z-50 rounded-md bg-gold px-4 py-2 font-medium text-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          Skip to content
        </a>
        {children}
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
