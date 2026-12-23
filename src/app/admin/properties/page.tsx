import type { Metadata } from "next";
import Link from "next/link";
import { PropertyBadge } from "@/components/console/badges";
import { EmptyState, PageHeader } from "@/components/console/console-shell";
import { Filters, pageOf, Pager, textOf } from "@/components/console/filters";
import { PropertyPhoto } from "@/components/property/property-card";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatPropertyPrice, listingLabel } from "@/lib/format";
import { requireRole } from "@/lib/session";
import type { Prisma } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Property" };
const SIZE = 40;

export default async function AdminProperties({ searchParams }: PageProps<"/admin/properties">) {
  await requireRole(["STAFF"], "/admin/properties");
  const sp = await searchParams;
  const q = textOf(sp.q);
  const page = pageOf(sp.page);
  const status = (["DRAFT", "AVAILABLE", "UNDER_OFFER", "CLOSED"] as const).find((s) => s === sp.status);
  const like = { contains: q, mode: "insensitive" } as const;
  const where: Prisma.PropertyWhereInput = { status, ...(q ? { OR: [{ title: like }, { area: like }, { city: like }] } : {}) };
  const [rows, total] = await Promise.all([
    db.property.findMany({ where, orderBy: { updatedAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { images: { orderBy: { position: "asc" }, take: 1 }, _count: { select: { enquiries: true } } } }),
    db.property.count({ where }),
  ]);
  return (
    <>
      <PageHeader title="Property" actions={<Link href="/admin/properties/new" className={buttonVariants()}>Add a property</Link>} />
      <Filters path="/admin/properties" q={q} param="status" value={status ?? ""} placeholder="Search by title or place" options={[["", "All"], ["AVAILABLE", "Available"], ["UNDER_OFFER", "Under offer"], ["DRAFT", "Drafts"], ["CLOSED", "Sold or let"]]} />
      {rows.length ? (
        <>
          <ul className="divide-y rounded-lg border">
            {rows.map((p) => (
              <li key={p.id} className="relative flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 hover:bg-muted/60">
                <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md bg-muted [&_svg]:size-6"><PropertyPhoto src={p.images[0]?.url} alt="" sizes="64px" /></div>
                <div className="min-w-0 flex-1 basis-44"><Link href={`/admin/properties/${p.id}`} className="font-semibold after:absolute after:inset-0">{p.title}</Link><p className="text-sm text-muted-foreground">{listingLabel[p.listing]}, {p.area}, {p.city}{p.hideLocation ? " · location private" : ""}</p></div>
                <span className="text-sm">{p._count.enquiries} {p._count.enquiries === 1 ? "enquiry" : "enquiries"}</span>
                <PropertyBadge status={p.status} /><span className="font-semibold tabular-nums">{formatPropertyPrice(p)}</span>
              </li>
            ))}
          </ul>
          <Pager path="/admin/properties" params={{ ...(q && { q }), ...(status && { status }) }} page={page} total={total} size={SIZE} />
        </>
      ) : <EmptyState title={q || status ? "Nothing matches that" : "No property yet"} />}
    </>
  );
}
