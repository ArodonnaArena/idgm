import type { Metadata } from "next";
import Link from "next/link";
import { OrderBadge } from "@/components/console/badges";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatDate, formatKobo } from "@/lib/format";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "My orders", robots: { index: false } };

export default async function AccountPage() {
  const user = await requireUser("/account");
  const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100, include: { items: { select: { id: true, name: true, quantity: true } } } });
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl font-bold">My orders</h1>
        <Link href="/account/settings" className="font-medium text-primary underline-offset-4 hover:underline">Account settings</Link>
      </div>
      {orders.length ? (
        <ul className="mt-8 divide-y border-y">
          {orders.map((o) => (
            <li key={o.id} className="relative flex flex-wrap items-center gap-x-6 gap-y-2 py-5 hover:bg-muted/50">
              <div className="min-w-0 flex-1 basis-60">
                <Link href={`/order/${o.number}`} className="font-semibold after:absolute after:inset-0">{o.number}</Link>
                <p className="truncate text-sm text-muted-foreground">{formatDate(o.createdAt)}: {o.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</p>
              </div>
              <OrderBadge status={o.status} method={o.method} />
              <p className="font-semibold tabular-nums">{formatKobo(o.totalKobo)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 rounded-lg bg-muted px-6 py-16 text-center">
          <p className="text-lg font-semibold">No orders yet</p>
          <p className="mt-1 text-muted-foreground">Ordered without logging in? <Link href="/track" className="font-medium text-primary underline underline-offset-4">Find it here</Link>.</p>
          <Link href="/shop" className={buttonVariants({ size: "lg", className: "mt-5" })}>Go to the shop</Link>
        </div>
      )}
    </div>
  );
}
