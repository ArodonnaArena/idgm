import type { Metadata } from "next";
import Link from "next/link";
import { OrderBadge } from "@/components/console/badges";
import { EmptyState, PageHeader, StatTile } from "@/components/console/console-shell";
import { db } from "@/lib/db";
import { formatDateTime, formatKobo } from "@/lib/format";
import { paystackConfigured } from "@/lib/paystack";
import { requireRole } from "@/lib/session";
import { getBankDetails, getContact } from "@/lib/settings";

export const metadata: Metadata = { title: "Overview" };

export default async function AdminHome() {
  const me = await requireRole(["STAFF"], "/admin");
  const isAdmin = me.role === "ADMIN";
  const since = new Date(new Date().getTime() - 30 * 86_400_000);
  const [toSend, transfers, messages, attention, low, sales, recent, bank, contact] = await Promise.all([
    db.order.count({ where: { status: "PAID" } }),
    db.payment.count({ where: { provider: "BANK_TRANSFER", state: "PENDING" } }),
    db.enquiry.count({ where: { handledAt: null } }),
    db.order.findMany({ where: { attention: { not: null } }, orderBy: { updatedAt: "desc" }, take: 10, select: { id: true, number: true, attention: true } }),
    db.product.findMany({ where: { status: "ACTIVE", stock: { lte: db.product.fields.lowStockAt } }, orderBy: { stock: "asc" }, take: 8, select: { id: true, name: true, stock: true } }),
    isAdmin ? db.payment.aggregate({ where: { state: "SUCCESS", verifiedAt: { gte: since } }, _sum: { amountKobo: true }, _count: true }) : null,
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, select: { id: true, number: true, name: true, totalKobo: true, status: true, method: true, createdAt: true } }),
    getBankDetails(),
    getContact(),
  ]);
  const todo = isAdmin
    ? [!paystackConfigured() && !bank && { href: "/admin/settings", text: "Customers can't pay yet. Add your bank account in Settings, or connect Paystack." }, !contact.phone && { href: "/admin/settings", text: "Add a phone number, so customers can call you." }].filter((x) => !!x)
    : [];
  return (
    <>
      <PageHeader title="Overview" />
      {todo.length || attention.length ? (
        <ul className="mb-6 space-y-2">
          {todo.map((t) => <li key={t.text}><Link href={t.href} className="block rounded-lg bg-accent px-4 py-3 text-accent-foreground hover:underline">{t.text}</Link></li>)}
          {attention.map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="block rounded-lg bg-destructive/10 px-4 py-3 text-destructive hover:underline"><strong>{o.number}</strong>: {o.attention}</Link></li>)}
        </ul>
      ) : null}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Link href="/admin/orders?show=send"><StatTile label="Orders to send" value={toSend} tone={toSend ? "alert" : "default"} /></Link>
        <Link href="/admin/orders?show=transfers"><StatTile label="Transfers to check" value={transfers} tone={transfers ? "alert" : "default"} /></Link>
        <Link href="/admin/messages"><StatTile label="Messages to answer" value={messages} tone={messages ? "alert" : "default"} /></Link>
        {sales ? <StatTile label="Paid in the last 30 days" value={formatKobo(sales._sum.amountKobo ?? 0)} hint={`${sales._count} ${sales._count === 1 ? "payment" : "payments"}`} /> : null}
      </div>
      <div className="mt-8 grid gap-8 xl:grid-cols-[2fr_1fr]">
        <section>
          <h2 className="mb-3 text-xl font-bold">Newest orders</h2>
          {recent.length ? (
            <ul className="divide-y rounded-lg border">
              {recent.map((o) => (
                <li key={o.id} className="relative flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-muted/60">
                  <div className="min-w-0 flex-1 basis-40"><Link href={`/admin/orders/${o.id}`} className="font-medium after:absolute after:inset-0">{o.name}</Link><p className="text-xs text-muted-foreground">{o.number}, {formatDateTime(o.createdAt)}</p></div>
                  <OrderBadge status={o.status} method={o.method} /><span className="font-semibold tabular-nums">{formatKobo(o.totalKobo)}</span>
                </li>
              ))}
            </ul>
          ) : <EmptyState title="No orders yet">They&apos;ll show up here as customers buy.</EmptyState>}
        </section>
        <section>
          <h2 className="mb-3 text-xl font-bold">Running low</h2>
          {low.length ? (
            <ul className="divide-y rounded-lg border">{low.map((p) => <li key={p.id}><Link href={`/admin/products/${p.id}`} className="flex justify-between gap-4 px-4 py-3 hover:bg-muted/60"><span>{p.name}</span><span className="shrink-0 font-semibold">{p.stock ? `${p.stock} left` : "Sold out"}</span></Link></li>)}</ul>
          ) : <EmptyState title="Stock levels are fine" />}
        </section>
      </div>
    </>
  );
}
