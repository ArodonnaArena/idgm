import "server-only";
import { randomBytes } from "node:crypto";
import { revalidateTag } from "next/cache";
import { db } from "@/lib/db";
import { formatKobo } from "@/lib/format";
import type { VerifiedTransaction } from "@/lib/paystack";
import type { Prisma } from "@/generated/prisma/client";

export function newReference(prefix: "PSK" | "TRF") {
  return `IDGM-${prefix}-${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString("hex").toUpperCase()}`;
}

export type FulfilResult =
  | { ok: true; orderId: string; alreadyDone: boolean }
  | { ok: false; reason: "not_found" | "not_successful" | "amount_mismatch" | "currency_mismatch" };

/**
 * Marks a Paystack payment successful and the order paid — exactly once, however many times it is called
 * (the browser callback and the webhook usually both arrive). Everything is checked against our own record:
 * the reference must be one we created, and the amount and currency must match what we asked for.
 */
export async function fulfilPaystackPayment(tx: VerifiedTransaction): Promise<FulfilResult> {
  const payment = await db.payment.findUnique({
    where: { reference: tx.reference },
    select: { id: true, state: true, amountKobo: true, currency: true, provider: true, orderId: true },
  });
  if (!payment || payment.provider !== "PAYSTACK") return { ok: false, reason: "not_found" };
  if (payment.state === "SUCCESS" || payment.state === "REFUNDED") return { ok: true, orderId: payment.orderId, alreadyDone: true };
  if (tx.status !== "success") {
    if (tx.status === "failed") await db.payment.updateMany({ where: { id: payment.id, state: "PENDING" }, data: { state: "FAILED", raw: tx as object } });
    return { ok: false, reason: "not_successful" };
  }
  // Money moved but not the right money: record it as failed with a note, so an admin can refund it.
  const wrongCurrency = tx.currency?.toUpperCase() !== payment.currency;
  if (wrongCurrency || tx.amount < payment.amountKobo) {
    const note = wrongCurrency
      ? `Paid in ${tx.currency ?? "an unknown currency"} instead of ${payment.currency}. Check Paystack and refund if needed.`
      : `Paid ${formatKobo(tx.amount)} but the order was ${formatKobo(payment.amountKobo)}. Check Paystack and refund if needed.`;
    await db.$transaction([
      db.payment.updateMany({ where: { id: payment.id, state: { in: ["PENDING", "FAILED"] } }, data: { state: "FAILED", note, raw: tx as object } }),
      db.order.update({ where: { id: payment.orderId }, data: { attention: note } }),
    ]);
    return { ok: false, reason: wrongCurrency ? "currency_mismatch" : "amount_mismatch" };
  }
  return settlePayment(payment.id, { raw: tx as object });
}

/**
 * Shared by Paystack and admin-approved bank transfers. Only the first caller has any effect.
 * Takes the goods out of stock, and flags the order for a person when something doesn't add up.
 */
export async function settlePayment(paymentId: string, extra: { raw?: object; actorId?: string }): Promise<FulfilResult> {
  const result = await db.$transaction(async (t) => {
    // Claim the payment atomically: only one request can move it out of PENDING/FAILED.
    const claimed = await t.payment.updateMany({
      where: { id: paymentId, state: { in: ["PENDING", "FAILED"] } },
      data: { state: "SUCCESS", verifiedAt: new Date(), note: null, ...(extra.raw ? { raw: extra.raw } : {}) },
    });
    const payment = await t.payment.findUniqueOrThrow({ where: { id: paymentId }, select: { orderId: true, reference: true, provider: true } });
    if (claimed.count === 0) return { ok: true as const, orderId: payment.orderId, alreadyDone: true };

    const moved = await t.order.updateMany({ where: { id: payment.orderId, status: "AWAITING_PAYMENT" }, data: { status: "PAID", paidAt: new Date() } });
    if (moved.count === 0) {
      const o = await t.order.findUniqueOrThrow({ where: { id: payment.orderId }, select: { status: true } });
      const attention =
        o.status === "CANCELLED"
          ? `Payment ${payment.reference} arrived after this order was cancelled. Refund it, or contact the customer.`
          : `This order was paid twice. Refund payment ${payment.reference}.`;
      await t.order.update({ where: { id: payment.orderId }, data: { attention } });
    } else {
      await t.orderEvent.create({ data: { orderId: payment.orderId, status: "PAID" } });
      const short = await takeStock(t, payment.orderId);
      if (short.length) {
        await t.order.update({ where: { id: payment.orderId }, data: { attention: `Not enough in stock for: ${short.join(", ")}. Restock, or contact the customer.` } });
      }
    }
    await t.auditLog.create({
      data: {
        actorId: extra.actorId ?? null,
        action: payment.provider === "PAYSTACK" ? "payment.paystack.success" : "payment.transfer.approved",
        targetType: "order",
        targetId: payment.orderId,
        details: { reference: payment.reference },
      },
    });
    return { ok: true as const, orderId: payment.orderId, alreadyDone: false };
  });
  revalidateTag("products", { expire: 0 });
  return result;
}

/** Takes what it can, never below zero, and returns the names of anything that ran short. */
async function takeStock(t: Prisma.TransactionClient, orderId: string) {
  // Always in the same order, so two payments at once can't each wait for the other.
  const items = await t.orderItem.findMany({ where: { orderId }, orderBy: { productId: "asc" }, select: { id: true, productId: true, name: true, quantity: true } });
  const short: string[] = [];
  for (const i of items) {
    if (!i.productId) {
      short.push(i.name);
      continue;
    }
    // The row is locked while we look, so two payments at once can't both take the last one.
    const [row] = await t.$queryRaw<{ stock: number }[]>`SELECT "stock" FROM "Product" WHERE "id" = ${i.productId} FOR UPDATE`;
    const taken = Math.min(i.quantity, Math.max(0, row?.stock ?? 0));
    if (taken > 0) await t.product.update({ where: { id: i.productId }, data: { stock: { decrement: taken } } });
    await t.orderItem.update({ where: { id: i.id }, data: { taken } });
    if (taken < i.quantity) short.push(`${i.name} (${i.quantity - taken} short)`);
  }
  return short;
}

/** Puts back exactly what was taken (when a paid order is cancelled). */
export async function returnStock(t: Prisma.TransactionClient, orderId: string) {
  const items = await t.orderItem.findMany({ where: { orderId, taken: { gt: 0 } }, orderBy: { productId: "asc" }, select: { id: true, productId: true, taken: true } });
  for (const i of items) {
    if (i.productId) await t.product.update({ where: { id: i.productId }, data: { stock: { increment: i.taken } } });
    await t.orderItem.update({ where: { id: i.id }, data: { taken: 0 } });
  }
}
