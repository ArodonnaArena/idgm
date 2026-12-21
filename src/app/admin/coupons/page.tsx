import type { Metadata } from "next";
import { ActionButton } from "@/components/console/action-button";
import { Tone } from "@/components/console/badges";
import { PageHeader } from "@/components/console/console-shell";
import { CouponForm } from "@/components/console/small-forms";
import { setCouponActive } from "@/lib/actions/admin-catalog";
import { db } from "@/lib/db";
import { formatDate, formatKobo } from "@/lib/format";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Discount codes" };

export default async function AdminCoupons() {
  await requireRole([], "/admin/coupons");
  const rows = await db.coupon.findMany({ orderBy: { createdAt: "desc" }, take: 200, include: { _count: { select: { orders: { where: { paidAt: { not: null }, status: { not: "CANCELLED" } } } } } } });
  return (
    <div className="max-w-4xl">
      <PageHeader title="Discount codes" />
      <CouponForm />
      {rows.length ? (
        <ul className="mt-8 divide-y rounded-lg border">
          {rows.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="font-semibold">{c.code}</p>
                <p className="text-sm text-muted-foreground">
                  {c.kind === "PERCENT" ? `${c.value}% off` : c.kind === "FIXED" ? `${formatKobo(c.value)} off` : "Free delivery"}
                  {c.minSubtotalKobo ? `, spend ${formatKobo(c.minSubtotalKobo)} or more` : ""}{c.endsAt ? `, until ${formatDate(c.endsAt)}` : ""}
                </p>
              </div>
              <span className="text-sm">Used {c._count.orders}{c.maxUses !== null ? ` of ${c.maxUses}` : ""} {c.maxUses === null && c._count.orders === 1 ? "time" : "times"}</span>
              {c.active ? <Tone tone="green">On</Tone> : <Tone tone="grey">Off</Tone>}
              <ActionButton action={setCouponActive.bind(null, c.id, !c.active)}>{c.active ? "Turn off" : "Turn on"}</ActionButton>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
