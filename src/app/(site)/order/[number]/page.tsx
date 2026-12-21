import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckIcon } from "lucide-react";
import { OrderRefresher, PayPanel } from "@/components/shop/pay-panel";
import { PrintButton } from "@/components/site/print-button";
import { stateLabel } from "@/lib/company";
import { formatDateTime, formatKobo } from "@/lib/format";
import { statusLabel } from "@/lib/order-status";
import { getCustomerOrder } from "@/lib/orders";
import { paystackConfigured } from "@/lib/paystack";
import { getBankDetails } from "@/lib/settings";
import { cn } from "@/lib/utils";

// The address holds the order's secret key, so it is never passed on to other sites.
export const metadata: Metadata = { title: "Your order", robots: { index: false }, referrer: "same-origin" };

export default async function OrderPage({ params, searchParams }: PageProps<"/order/[number]">) {
  const [{ number }, sp] = await Promise.all([params, searchParams]);
  const key = typeof sp.key === "string" ? sp.key : null;
  const [order, bank] = await Promise.all([getCustomerOrder(number, key), getBankDetails()]);
  if (!order) notFound();

  const unpaid = order.status === "AWAITING_PAYMENT";
  const transfers = order.payments.filter((p) => p.provider === "BANK_TRANSFER");
  const checking = transfers.some((p) => p.state === "PENDING");
  const rejected = !checking && transfers[0]?.state === "REJECTED" ? transfers[0].note : null;
  const refunded = order.payments.some((p) => p.state === "REFUNDED");
  const paid = order.payments.some((p) => p.state === "SUCCESS");
  const steps = (["PAID", "SHIPPED", "DELIVERED"] as const).map((s) => ({ s, at: order.events.findLast((e) => e.status === s) }));
  const message =
    unpaid && sp.status === "failed" ? "The payment didn't go through and the order isn't paid. You can try again below."
    : unpaid && sp.status === "unreachable" ? "We couldn't reach Paystack just now. Your order is saved, so please try again below."
    : unpaid && sp.status === "checking" ? "We're confirming your payment with Paystack. This page will update by itself."
    : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {unpaid && sp.status === "checking" ? <OrderRefresher /> : null}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-muted-foreground">Order {order.number}</p>
          <h1 className="text-4xl font-bold">
            {order.status === "PAID" ? `Thank you, ${order.name.split(" ")[0]}` : unpaid ? (checking ? "We're checking your transfer" : "Your order is saved") : statusLabel(order.status, order.method)}
          </h1>
          {order.status === "PAID" ? <p className="mt-2 text-lg text-muted-foreground">We&apos;ve got your payment and we&apos;re preparing your order.</p> : null}
          {checking ? <p className="mt-2 text-lg text-muted-foreground">We&apos;ll email {order.email} when it&apos;s confirmed.</p> : null}
        </div>
        <div className="print:hidden"><PrintButton /></div>
      </div>
      {message ? <p role="status" className="mt-6 rounded-lg bg-accent px-4 py-3 text-accent-foreground">{message}</p> : null}

      {order.status === "CANCELLED" ? (
        <p className="mt-6 rounded-lg bg-muted px-4 py-3">{order.events.findLast((e) => e.status === "CANCELLED")?.note ?? "This order was cancelled."}{refunded ? " Your refund has been sent." : paid ? " We'll arrange your refund." : ""}</p>
      ) : unpaid ? null : (
        <ol className="mt-8 grid gap-4 sm:grid-cols-3">
          {steps.map(({ s, at }) => (
            <li key={s} className={cn("border-t-4 pt-3", at ? "border-leaf" : "border-border text-muted-foreground")}>
              <p className="flex items-center gap-1.5 font-semibold">{at ? <CheckIcon className="size-4 text-leaf" /> : null} {s === "PAID" ? "Paid" : statusLabel(s, order.method)}</p>
              {at ? <p className="text-sm text-muted-foreground">{formatDateTime(at.createdAt)}</p> : null}
              {at?.note ? <p className="mt-1 text-sm whitespace-pre-line">{at.note}</p> : null}
            </li>
          ))}
        </ol>
      )}

      {unpaid && !checking ? <PayPanel number={order.number} orderKey={key} total={formatKobo(order.totalKobo)} card={paystackConfigured()} bank={bank} rejected={rejected} preferBank={!order.payments.some((p) => p.provider === "PAYSTACK")} /> : null}

      <div className="mt-10 grid gap-8 md:grid-cols-[1.5fr_1fr]">
        <section>
          <h2 className="text-xl font-bold">What you ordered</h2>
          <ul className="mt-3 divide-y border-y">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-3">
                <div><p className="font-medium">{i.name}</p><p className="text-sm text-muted-foreground">{i.quantity} × {formatKobo(i.priceKobo)}{i.unit ? `, ${i.unit}` : ""}</p></div>
                <p className="tabular-nums">{formatKobo(i.priceKobo * i.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 tabular-nums">
            {order.discountKobo ? <div className="flex justify-between"><dt>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt><dd>−{formatKobo(order.discountKobo)}</dd></div> : null}
            <div className="flex justify-between"><dt>{order.method === "PICKUP" ? "Collection" : "Delivery"}</dt><dd>{order.deliveryKobo ? formatKobo(order.deliveryKobo) : "Free"}</dd></div>
            <div className="flex justify-between pt-1 text-lg font-bold"><dt>Total</dt><dd>{formatKobo(order.totalKobo)}</dd></div>
          </dl>
        </section>
        <section>
          <h2 className="text-xl font-bold">{order.method === "PICKUP" ? "Collection" : "Delivery"}</h2>
          <div className="mt-3 space-y-1">
            <p className="font-medium">{order.name}</p>
            {order.method === "DELIVERY" ? <p>{order.address}<br />{order.city}, {order.state ? stateLabel(order.state) : ""}</p> : <p>You&apos;ll collect this order.</p>}
            <p>{order.phone}</p>
            {order.note ? <p className="pt-2 text-sm text-muted-foreground">Note: {order.note}</p> : null}
          </div>
          <p className="mt-6 text-sm print:hidden">Need help? <Link href="/contact" className="font-medium text-primary underline underline-offset-4">Contact us</Link> and quote {order.number}.</p>
        </section>
      </div>
    </div>
  );
}
