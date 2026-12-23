import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/console/action-button";
import { OrderBadge, RoleBadge } from "@/components/console/badges";
import { EmptyState } from "@/components/console/console-shell";
import { setUserRole } from "@/lib/actions/admin-settings";
import { db } from "@/lib/db";
import { formatDate, formatKobo } from "@/lib/format";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Person" };
const roles = {
  CUSTOMER: { label: "Make customer", help: "They lose access to the admin area. Their orders stay." },
  STAFF: { label: "Make shop manager", help: "They can add and manage products, orders, property and messages, but not payments, people or settings." },
  ADMIN: { label: "Make admin", help: "They get full control, including payments, people and bank details. Only do this for someone you trust completely." },
} as const;

export default async function AdminUser({ params }: PageProps<"/admin/users/[id]">) {
  const { id } = await params;
  const me = await requireRole([], `/admin/users/${id}`);
  const u = await db.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true, orders: { orderBy: { createdAt: "desc" }, take: 50, select: { id: true, number: true, status: true, method: true, totalKobo: true, createdAt: true } } } });
  if (!u) notFound();
  return (
    <div className="max-w-4xl">
      <Link href="/admin/users" className="text-sm text-muted-foreground hover:underline">← Everyone</Link>
      <div className="mt-2 flex flex-wrap items-center gap-3"><h1 className="text-3xl font-bold">{u.name}</h1><RoleBadge role={u.role} /></div>
      <p className="text-muted-foreground">{u.email}{u.phone ? `, ${u.phone}` : ""}. Joined {formatDate(u.createdAt)}.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {u.id === me.id ? <p className="text-sm text-muted-foreground">This is you. Another admin has to change your role.</p> : (["CUSTOMER", "STAFF", "ADMIN"] as const).filter((r) => r !== u.role).map((r) => (
          <ActionButton key={r} action={setUserRole.bind(null, u.id, r)} confirm={{ title: `${roles[r].label}: ${u.name}?`, body: roles[r].help, confirmLabel: roles[r].label, destructive: r === "ADMIN" }}>{roles[r].label}</ActionButton>
        ))}
      </div>
      <h2 className="mt-10 mb-3 text-xl font-bold">Orders</h2>
      {u.orders.length ? (
        <ul className="divide-y rounded-lg border">{u.orders.map((o) => <li key={o.id} className="relative flex flex-wrap items-center gap-4 px-4 py-3 hover:bg-muted/60"><Link href={`/admin/orders/${o.id}`} className="flex-1 font-medium after:absolute after:inset-0">{o.number}</Link><span className="text-sm text-muted-foreground">{formatDate(o.createdAt)}</span><OrderBadge status={o.status} method={o.method} /><span className="font-semibold tabular-nums">{formatKobo(o.totalKobo)}</span></li>)}</ul>
      ) : <EmptyState title="No orders" />}
    </div>
  );
}
