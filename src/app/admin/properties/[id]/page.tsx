import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/console/action-button";
import { PageHeader } from "@/components/console/console-shell";
import { PropertyForm } from "@/components/console/property-form";
import { deleteProperty } from "@/lib/actions/admin-catalog";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Property" };
const t = (n: number | null | undefined) => (n == null ? "" : String(n));

export default async function AdminProperty({ params }: PageProps<"/admin/properties/[id]">) {
  const { id } = await params;
  await requireRole(["STAFF"], `/admin/properties/${id}`);
  const isNew = id === "new";
  const p = isNew ? null : await db.property.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } } } });
  if (!isNew && !p) notFound();
  const shown = p?.status === "AVAILABLE" || p?.status === "UNDER_OFFER";
  return (
    <div className="max-w-3xl">
      <Link href="/admin/properties" className="text-sm text-muted-foreground hover:underline">← All property</Link>
      <PageHeader title={p?.title ?? "New property"} actions={p && shown ? <Link href={`/properties/${p.slug}`} className="font-medium text-primary hover:underline">See it on the website</Link> : null} />
      <PropertyForm
        key={id}
        id={p?.id ?? null}
        initial={{
          title: p?.title ?? "", description: p?.description ?? "", listing: p?.listing ?? "SALE", type: p?.type ?? "HOUSE", status: p?.status ?? "DRAFT", featured: p?.featured ?? false, price: t(p?.priceNaira), rentPeriod: p?.rentPeriod ?? "year",
          area: p?.area ?? "", city: p?.city ?? "", state: p?.state ?? "", hideLocation: p?.hideLocation ?? false, bedrooms: t(p?.bedrooms), bathrooms: t(p?.bathrooms), sizeSqm: t(p?.sizeSqm), features: p?.features.join("\n") ?? "", images: p?.images.map((i) => i.url) ?? [],
        }}
      />
      {p ? <div className="mt-10 border-t pt-5"><ActionButton variant="destructive" action={deleteProperty.bind(null, p.id)} confirm={{ title: `Delete ${p.title}?`, body: "Messages about it are kept. This can't be undone.", confirmLabel: "Delete", destructive: true }}>Delete this property</ActionButton></div> : null}
    </div>
  );
}
