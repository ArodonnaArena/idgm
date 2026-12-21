import type { Metadata } from "next";
import Link from "next/link";
import { TriangleAlertIcon } from "lucide-react";
import { OrderBadge, Tone } from "@/components/console/badges";
import { EmptyState, PageHeader } from "@/components/console/console-shell";
import { Filters, pageOf, Pager, textOf } from "@/components/console/filters";
import { db } from "@/lib/db";
import { formatDateTime, formatKobo } from "@/lib/format";
import { requireRole } from "@/lib/session";
import type { Prisma } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Orders" };
const SIZE = 30;

const views: Record<string, Prisma.OrderWhereInput> = {
  "": {},
  send: { status: "PAID" },
  transfers: { payments: { some: { provider: "BANK_TRANSFER", state: "PENDING" } } },
  attention: { attention: { not: null } },
  unpaid: { status: "AWAITING_PAYMENT" },
  sent: { status: "SHIPPED" },
  done: { status: "DELIVERED" },
  cancelled: { status: "CANCELLED" },
};

export default async function AdminOrders({ searchParams }: PageProps<"/admin/orders">) {
  await requireRole(["STAFF"], "/admin/orders");
  const sp = await searchParams;
  const show = Object.hasOwn(views, textOf(sp.show)) ? textOf(sp.show) : "";
  const q = textOf(sp.q);
  const page = pageOf(sp.page);
  const like = { contains: q, mode: "insensitive" } as const;
  const where: Prisma.OrderWhereInput = { ...views[show], ...(q ? { OR: [{ number: like }, { name: like }, { email: like }, { phone: like }, { payments: { some: { OR: [{ reference: like }, { bankRef: like }] } } }] } : {}) };
  const [orders, total] = await Promise.all([
    db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { items: { select: { name: true, quantity: true } }, payments: { where: { provider: "BANK_TRANSFER", state: "PENDING" }, select: { id: true } } } }),
    db.order.count({ where }),
  ]);
  return (
    <>
      <PageHeader title="Orders" />
      <Filters path="/admin/orders" q={q} param="show" value={show} placeholder="Number, name, email or reference" options={[["", "All"], ["send", "To send"], ["transfers", "Check transfer"], ["attention", "Needs attention"], ["unpaid", "Unpaid"], ["sent", "Sent"], ["done", "Finished"], ["cancelled", "Cancelled"]]} />
      {orders.length ? (
        <>
          <ul className="divide-y rounded-lg border">
            {orders.map((o) => (
              <li key={o.id} className="relative flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3.5 hover:bg-muted/60">
                <div className="min-w-0 flex-1 basis-56">
                  <Link href={`/admin/orders/${o.id}`} className="font-semibold after:absolute after:inset-0">{o.name}</Link>
                  <p className="truncate text-sm text-muted-foreground">{o.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</p>
                  <p className="text-xs text-muted-foreground">{o.number}, {formatDateTime(o.createdAt)}, {o.method === "PICKUP" ? "collecting" : o.state}</p>
                </div>
                {o.attention ? <span className="flex items-center gap-1 text-sm font-medium text-destructive"><TriangleAlertIcon className="size-4" /> Needs attention</span> : null}
                {o.payments.length ? <Tone tone="gold">Check transfer</Tone> : <OrderBadge status={o.status} method={o.method} />}
                <span className="ml-auto text-right font-semibold tabular-nums sm:w-28">{formatKobo(o.totalKobo)}</span>
              </li>
            ))}
          </ul>
          <Pager path="/admin/orders" params={{ ...(q && { q }), ...(show && { show }) }} page={page} total={total} size={SIZE} />
        </>
      ) : <EmptyState title={q || show ? "No orders match that" : "No orders yet"} />}
    </>
  );
}
