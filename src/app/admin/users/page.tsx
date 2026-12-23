import type { Metadata } from "next";
import Link from "next/link";
import { RoleBadge } from "@/components/console/badges";
import { EmptyState, PageHeader } from "@/components/console/console-shell";
import { Filters, pageOf, Pager, textOf } from "@/components/console/filters";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireRole } from "@/lib/session";
import type { Prisma } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "People" };
const SIZE = 50;

export default async function AdminUsers({ searchParams }: PageProps<"/admin/users">) {
  await requireRole([], "/admin/users");
  const sp = await searchParams;
  const q = textOf(sp.q);
  const page = pageOf(sp.page);
  const role = (["CUSTOMER", "STAFF", "ADMIN"] as const).find((r) => r === sp.role);
  const like = { contains: q, mode: "insensitive" } as const;
  const where: Prisma.UserWhereInput = { role, ...(q ? { OR: [{ name: like }, { email: like }] } : {}) };
  const [rows, total] = await Promise.all([db.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, select: { id: true, name: true, email: true, role: true, createdAt: true, _count: { select: { orders: true } } } }), db.user.count({ where })]);
  return (
    <>
      <PageHeader title="People" description="Everyone with an account. Open someone to make them a shop manager or an admin." />
      <Filters path="/admin/users" q={q} param="role" value={role ?? ""} placeholder="Search by name or email" options={[["", "Everyone"], ["CUSTOMER", "Customers"], ["STAFF", "Shop managers"], ["ADMIN", "Admins"]]} />
      {rows.length ? (
        <>
          <ul className="divide-y rounded-lg border">
            {rows.map((u) => (
              <li key={u.id} className="relative flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-3 hover:bg-muted/60">
                <div className="min-w-0 flex-1 basis-56"><Link href={`/admin/users/${u.id}`} className="font-semibold after:absolute after:inset-0">{u.name}</Link><p className="truncate text-sm text-muted-foreground">{u.email}</p></div>
                <span className="text-sm text-muted-foreground">{u._count.orders} {u._count.orders === 1 ? "order" : "orders"}, joined {formatDate(u.createdAt)}</span><RoleBadge role={u.role} />
              </li>
            ))}
          </ul>
          <Pager path="/admin/users" params={{ ...(q && { q }), ...(role && { role }) }} page={page} total={total} size={SIZE} />
        </>
      ) : <EmptyState title="Nobody matches that" />}
    </>
  );
}
