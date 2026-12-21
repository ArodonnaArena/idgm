import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/app-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/order", "/cart", "/checkout", "/api"] },
    sitemap: `${appUrl}/sitemap.xml`,
  };
}
