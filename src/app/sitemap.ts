import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/app-url";
import { getSitemapItems } from "@/lib/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, properties } = await getSitemapItems();
  return [
    ...["", "/shop", "/properties", "/services", "/delivery", "/about", "/contact", "/privacy", "/terms", "/refunds"].map((path) => ({ url: `${appUrl}${path}` })),
    ...products.map((p) => ({ url: `${appUrl}/shop/${p.slug}`, lastModified: p.updatedAt })),
    ...properties.map((p) => ({ url: `${appUrl}/properties/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
