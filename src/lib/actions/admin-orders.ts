"use server";

import { refresh, updateTag } from "next/cache";
import { db } from "@/lib/db";
import { emails, sendLater } from "@/lib/email";
import { formatKobo } from "@/lib/format";
import { notifyOrderPaid } from "@/lib/notify";
import { returnStock, settlePayment } from "@/lib/payments";
import { assertRole } from "@/lib/session";
import type { Role } from "@/generated/prisma/enums";

type Result = { ok: true; message?: string } | { ok: false; error: string };
class Stop extends Error {}

/** Checks the role, runs the change, and turns expected problems into a message. */
async function run(roles: Role[], fn: (userId: string) => Promise<string>): Promise<Result> {
  try {
    const user = await assertRole(roles);
    const message = await fn(user.id);
    refresh();
    return { ok: true, message };
  } catch (e) {
    if (e instanceof Stop) return { ok: false, error: e.message };
    console.error("Order action failed", e);
    return { ok: false, error: "That didn't work. Please refresh the page and try again." };
  }
}
const reasonOf = (r?: string) => {
  const t = String(r ?? "").trim().slice(0, 500);
  if (t.length < 3) throw new Stop("Please give a reason.");
  return t;
};

export async function approveTransfer(paymentId: string): Promise<Result> {
  return run([], async (actorId) => {
    const p = await db.payment.findUnique({ where: { id: paymentId }, select: { state: true, provider: true } });
    if (p?.provider !== "BANK_TRANSFER" || p.state !== "PENDING") throw new Stop("This transfer has already been dealt with.");
    const r = await settlePayment(paymentId, { actorId });
    if (r.ok && !r.alreadyDone) {
      const o = await db.order.findUnique({ where: { id: r.orderId }, select: { status: true } });
      if (o?.status === "PAID") notifyOrderPaid(r.orderId);
    }
    return "Transfer approved.";
  });
}

export async function rejectTransfer(paymentId: string, reason?: string): Promise<Result> {
  return run([], async (actorId) => {
    const note = reasonOf(reason);
    const done = await db.payment.updateMany({ where: { id: paymentId, provider: "BANK_TRANSFER", state: "PENDING" }, data: { state: "REJECTED", note } });
    if (!done.count) throw new Stop("This transfer has already been dealt with.");
    const p = await db.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { order: true } });
    await db.auditLog.create({ data: { actorId, action: "payment.transfer.rejected", targetType: "order", targetId: p.orderId, details: { order: p.order.number, reason: note } } });
    sendLater(emails.transferRejected(p.order, note));
    return "Transfer rejected. We've emailed the customer.";
  });
}

export async function markSent(orderId: string, note?: string): Promise<Result> {
  return run(["STAFF"], async (actorId) => {
    const text = String(note ?? "").trim().slice(0, 500) || null;
    const order = await db.$transaction(async (t) => {
      const moved = await t.order.updateMany({ where: { id: orderId, status: "PAID" }, data: { status: "SHIPPED" } });
      if (!moved.count) throw new Stop("Only a paid order can be sent out.");
      const o = await t.order.findUniqueOrThrow({ where: { id: orderId } });
      await t.orderEvent.create({ data: { orderId, status: "SHIPPED", note: text } });
      await t.auditLog.create({ data: { actorId, action: "order.sent", targetType: "order", targetId: orderId, details: { order: o.number } } });
      return o;
    });
    sendLater(emails.orderSent(order, text));
    return "Done. We've emailed the customer.";
  });
}

export async function markDelivered(orderId: string): Promise<Result> {
  return run(["STAFF"], async (actorId) => {
    await db.$transaction(async (t) => {
      const moved = await t.order.updateMany({ where: { id: orderId, status: "SHIPPED" }, data: { status: "DELIVERED" } });
      if (!moved.count) throw new Stop("This order hasn't been sent out yet.");
      const o = await t.order.findUniqueOrThrow({ where: { id: orderId }, select: { number: true } });
      await t.orderEvent.create({ data: { orderId, status: "DELIVERED" } });
      await t.auditLog.create({ data: { actorId, action: "order.delivered", targetType: "order", targetId: orderId, details: { order: o.number } } });
    });
    return "Order finished.";
  });
}

/** Staff can cancel unpaid orders. Once money is involved, only an admin can. */
export async function cancelOrder(orderId: string, reason?: string): Promise<Result> {
  return run(["STAFF"], async (actorId) => {
    const note = reasonOf(reason);
    const me = await db.user.findUniqueOrThrow({ where: { id: actorId }, select: { role: true } });
    const { order, owed } = await db.$transaction(async (t) => {
      const before = await t.order.findUnique({ where: { id: orderId }, select: { status: true, payments: { where: { OR: [{ state: "SUCCESS" }, { state: "PENDING", provider: "BANK_TRANSFER" }] }, select: { state: true, amountKobo: true } } } });
      if (!before || (before.status !== "AWAITING_PAYMENT" && before.status !== "PAID")) throw new Stop("Orders can only be cancelled before they're sent out.");
      if (before.payments.some((p) => p.state === "PENDING")) throw new Stop("Approve or reject the bank transfer first.");
      if (before.status === "PAID" && me.role !== "ADMIN") throw new Stop("This order is paid, so only an admin can cancel it.");
      const owed = before.payments.reduce((n, p) => n + p.amountKobo, 0);
      const moved = await t.order.updateMany({ where: { id: orderId, status: before.status }, data: { status: "CANCELLED", attention: owed ? `Refund ${formatKobo(owed)} to the customer, then record it below.` : null } });
      if (!moved.count) throw new Stop("This order has just changed. Please refresh the page.");
      await returnStock(t, orderId);
      const order = await t.order.findUniqueOrThrow({ where: { id: orderId } });
      await t.orderEvent.create({ data: { orderId, status: "CANCELLED", note } });
      await t.auditLog.create({ data: { actorId, action: "order.cancelled", targetType: "order", targetId: orderId, details: { order: order.number, reason: note } } });
      return { order, owed };
    });
    updateTag("products");
    sendLater(emails.orderCancelled(order, note, owed > 0));
    return owed ? "Order cancelled. Now send the refund." : "Order cancelled.";
  });
}

/** Records a refund that was already sent from Paystack or the bank. No money moves from here. */
export async function recordRefund(paymentId: string, note?: string): Promise<Result> {
  return run([], async (actorId) => {
    const text = reasonOf(note);
    await db.$transaction(async (t) => {
      const done = await t.payment.updateMany({ where: { id: paymentId, state: "SUCCESS" }, data: { state: "REFUNDED", note: text } });
      if (!done.count) throw new Stop("Only a successful payment can be refunded.");
      const p = await t.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { order: { select: { id: true, number: true, status: true, payments: { where: { state: "SUCCESS" }, select: { id: true } } } } } });
      // Nothing left to sort out once a cancelled order is fully refunded, or only one payment remains on a paid one.
      const left = p.order.payments.length;
      if (p.order.status === "CANCELLED" ? left === 0 : left === 1) await t.order.update({ where: { id: p.order.id }, data: { attention: null } });
      await t.auditLog.create({ data: { actorId, action: "payment.refunded", targetType: "order", targetId: p.orderId, details: { order: p.order.number, reference: p.reference, reason: text } } });
    });
    return "Refund recorded.";
  });
}

export async function clearAttention(orderId: string): Promise<Result> {
  return run(["STAFF"], async (actorId) => {
    const o = await db.order.update({ where: { id: orderId }, data: { attention: null }, select: { number: true } });
    await db.auditLog.create({ data: { actorId, action: "order.resolved", targetType: "order", targetId: orderId, details: { order: o.number } } });
    return "Marked as sorted out.";
  });
}
