import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/console/action-button";
import { OrderBadge, PaymentBadge } from "@/components/console/badges";
import { SendForm } from "@/components/console/send-form";
import { PrintButton } from "@/components/site/print-button";
import { approveTransfer, cancelOrder, clearAttention, markDelivered, markSent, recordRefund, rejectTransfer } from "@/lib/actions/admin-orders";
import { stateLabel } from "@/lib/company";
import { db } from "@/lib/db";
import { formatDateTime, formatKobo } from "@/lib/format";
import { statusLabel } from "@/lib/order-status";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Order" };

export default async function AdminOrder({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  const me = await requireRole(["STAFF"], `/admin/orders/${id}`);
  const isAdmin = me.role === "ADMIN";
  const o = await db.order.findUnique({ where: { id }, include: { items: { orderBy: { name: "asc" } }, payments: { orderBy: { createdAt: "desc" } }, events: { orderBy: { createdAt: "asc" } } } });
  if (!o) notFound();
  const pickup = o.method === "PICKUP";
  const transfer = o.payments.find((p) => p.provider === "BANK_TRANSFER" && p.state === "PENDING");
  const canCancel = !transfer && (o.status === "AWAITING_PAYMENT" || (o.status === "PAID" && isAdmin));

  return (
    <>
      <Link href="/admin/orders" className="text-sm text-muted-foreground hover:underline print:hidden">← All orders</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold">{o.number}</h1>
        <OrderBadge status={o.status} method={o.method} />
        <div className="ml-auto print:hidden"><PrintButton /></div>
      </div>

      {o.attention ? (
        <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-destructive/10 px-4 py-3 print:hidden">
          <p className="font-medium text-destructive">{o.attention}</p>
          <ActionButton action={clearAttention.bind(null, o.id)}>It&apos;s sorted out</ActionButton>
        </div>
      ) : null}

      {transfer ? (
        <section className="mb-6 rounded-lg bg-accent p-5 print:hidden">
          <h2 className="text-xl font-bold">Check this bank transfer</h2>
          <p className="mt-1">Look for it in your bank account before you approve. A receipt can be faked.</p>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
            <dt>Amount</dt><dd className="font-bold">{formatKobo(transfer.amountKobo)}</dd>
            <dt>From</dt><dd className="font-medium">{transfer.senderName}</dd>
            <dt>Bank reference</dt><dd className="font-medium break-all">{transfer.bankRef}</dd>
            <dt>Sent in</dt><dd>{formatDateTime(transfer.createdAt)}</dd>
          </dl>
          {isAdmin ? (
            <div className="mt-5 flex flex-wrap gap-2">
              <ActionButton size="default" variant="default" action={approveTransfer.bind(null, transfer.id)} confirm={{ title: `Is ${formatKobo(transfer.amountKobo)} in your account?`, body: "Approving marks the order as paid and emails the customer.", confirmLabel: "Yes, approve it" }}>Approve</ActionButton>
              <ActionButton size="default" action={rejectTransfer.bind(null, transfer.id)} confirm={{ title: "Reject this transfer?", body: "The customer sees your reason and can try again.", reasonLabel: "Reason", confirmLabel: "Reject", destructive: true }}>Reject</ActionButton>
              {transfer.proofKey ? <a href={`/admin/receipts/${transfer.id}`} target="_blank" rel="noreferrer" className="self-center px-2 font-medium text-primary underline underline-offset-4">Open the receipt</a> : <span className="self-center px-2 text-sm">No receipt attached</span>}
            </div>
          ) : <p className="mt-4 font-medium">An admin needs to approve this.</p>}
        </section>
      ) : null}

      {o.status === "PAID" ? (
        <section className="mb-6 rounded-lg border p-5 print:hidden">
          <h2 className="mb-3 text-xl font-bold">{pickup ? "Ready to collect?" : "Ready to send?"}</h2>
          <SendForm action={markSent.bind(null, o.id)} pickup={pickup} />
        </section>
      ) : null}
      {o.status === "SHIPPED" ? (
        <section className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-5 print:hidden">
          <p className="font-medium">{pickup ? "Has the customer collected it?" : "Has it arrived?"}</p>
          <ActionButton size="default" variant="default" action={markDelivered.bind(null, o.id)}>{pickup ? "Mark as collected" : "Mark as delivered"}</ActionButton>
        </section>
      ) : null}

      <div className="grid gap-8 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-8">
          <section>
            <h2 className="text-xl font-bold">Items</h2>
            <ul className="mt-3 divide-y border-y">
              {o.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4 py-3">
                  <div><p className="font-medium">{i.quantity} × {i.name}</p><p className="text-sm text-muted-foreground">{i.sku}{i.unit ? `, ${i.unit}` : ""}, {formatKobo(i.priceKobo)} each</p></div>
                  <span className="tabular-nums">{formatKobo(i.priceKobo * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 tabular-nums">
              <Row k="Subtotal" v={formatKobo(o.subtotalKobo)} />
              {o.discountKobo || o.couponCode ? <Row k={`Discount${o.couponCode ? ` (${o.couponCode})` : ""}`} v={`−${formatKobo(o.discountKobo)}`} /> : null}
              <Row k={pickup ? "Collection" : "Delivery"} v={formatKobo(o.deliveryKobo)} />
              <div className="text-lg font-bold"><Row k="Total" v={formatKobo(o.totalKobo)} /></div>
            </dl>
          </section>
          <section className="print:hidden">
            <h2 className="text-xl font-bold">Payments</h2>
            {o.payments.length ? (
              <ul className="mt-3 divide-y border-y">
                {o.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="font-medium">{p.provider === "PAYSTACK" ? "Paystack" : "Bank transfer"}, {formatKobo(p.amountKobo)}</p>
                      <p className="text-xs break-all text-muted-foreground">{p.reference}{p.bankRef ? `, bank ref ${p.bankRef}` : ""}, {formatDateTime(p.createdAt)}</p>
                      {p.note ? <p className="text-sm">{p.note}</p> : null}
                    </div>
                    <PaymentBadge state={p.state} provider={p.provider} />
                    {isAdmin && p.state === "SUCCESS" ? <ActionButton action={recordRefund.bind(null, p.id)} confirm={{ title: "Record a refund?", body: "Send the money back from Paystack or your bank first. This only records it here.", reasonLabel: "How and when you refunded it", confirmLabel: "Record refund" }}>Record refund</ActionButton> : null}
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-muted-foreground">The customer hasn&apos;t tried to pay yet.</p>}
          </section>
        </div>
        <div className="space-y-8">
          <section>
            <h2 className="text-xl font-bold">{pickup ? "Customer, collecting" : "Deliver to"}</h2>
            <address className="mt-2 leading-7 not-italic">
              <strong>{o.name}</strong><br />
              {pickup ? null : <>{o.address}<br />{o.city}, {o.state ? stateLabel(o.state) : ""}<br /></>}
              <a href={`tel:${o.phone.replace(/[^\d+]/g, "")}`} className="text-primary hover:underline">{o.phone}</a><br />
              <a href={`mailto:${o.email}`} className="break-all text-primary hover:underline">{o.email}</a>
            </address>
            {o.note ? <p className="mt-3 rounded-lg bg-muted px-4 py-3">“{o.note}”</p> : null}
          </section>
          <section className="print:hidden">
            <h2 className="text-xl font-bold">History</h2>
            <ol className="mt-2 space-y-2">
              {o.events.map((e) => <li key={e.id}><span className="font-medium">{e.status === "AWAITING_PAYMENT" ? "Order placed" : e.status === "PAID" ? "Paid" : statusLabel(e.status, o.method)}</span> <span className="text-sm text-muted-foreground">{formatDateTime(e.createdAt)}</span>{e.note ? <p className="text-sm whitespace-pre-line">{e.note}</p> : null}</li>)}
            </ol>
          </section>
          {canCancel ? (
            <div className="border-t pt-5 print:hidden">
              <ActionButton variant="destructive" action={cancelOrder.bind(null, o.id)} confirm={{ title: `Cancel ${o.number}?`, body: o.status === "PAID" ? "The items go back into stock. You'll still need to refund the customer." : "The customer is told by email.", reasonLabel: "Reason (the customer sees this)", confirmLabel: "Cancel the order", destructive: true }}>Cancel this order</ActionButton>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between"><dt>{k}</dt><dd>{v}</dd></div>;
}
