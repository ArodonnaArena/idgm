"use server";

import { randomBytes, randomInt } from "node:crypto";
import { refresh } from "next/cache";
import { z } from "zod";
import { appUrl } from "@/lib/app-url";
import { states } from "@/lib/company";
import { db } from "@/lib/db";
import { emails, sendLater } from "@/lib/email";
import { allow, TOO_MANY } from "@/lib/limit";
import { notifyTeam } from "@/lib/notify";
import { getCustomerOrder, orderPath } from "@/lib/orders";
import { newReference } from "@/lib/payments";
import { initializeTransaction, paystackConfigured } from "@/lib/paystack";
import { MAX_LINES, MAX_ORDER_KOBO } from "@/lib/price";
import { quoteCart, type Quote } from "@/lib/quote";
import { getCurrentUser } from "@/lib/session";
import { getBankDetails } from "@/lib/settings";
import { newKey, UPLOAD_RULES, uploadTarget, type UploadTarget } from "@/lib/storage";
import { verifyUpload } from "@/lib/upload-checks";

type Fail = { ok: false; error: string };

const quoteSchema = z.object({
  lines: z.array(z.object({ id: z.string().min(1).max(64), qty: z.number().int().min(1).max(10_000) })).max(MAX_LINES),
  method: z.enum(["DELIVERY", "PICKUP"]),
  state: z.enum(states).optional(),
  coupon: z.string().max(40).optional(),
});

/** Prices the cart. Called whenever the cart, state or code changes. */
export async function getQuote(input: z.input<typeof quoteSchema>): Promise<Quote | null> {
  const parsed = quoteSchema.safeParse(input);
  return parsed.success ? quoteCart(parsed.data) : null;
}

const orderSchema = quoteSchema
  .extend({
    name: z.string().trim().min(2, "Enter your full name.").max(100),
    email: z
      .email("Enter a valid email address.")
      .max(160)
      .transform((e) => e.toLowerCase()),
    phone: z.string().trim().regex(/^\+?[\d\s()-]{7,20}$/, "Enter a phone number we can reach you on."),
    address: z.string().trim().max(240).optional(),
    city: z.string().trim().max(80).optional(),
    note: z.string().trim().max(500).optional(),
    payBy: z.enum(["PAYSTACK", "BANK_TRANSFER"]),
    /** The total the customer was shown. If prices moved since, we stop and show the new one. */
    shownTotalKobo: z.number().int(),
  })
  .superRefine((v, ctx) => {
    if (v.method !== "DELIVERY") return;
    if (!v.address || v.address.length < 5) ctx.addIssue({ code: "custom", path: ["address"], message: "Enter your street address." });
    if (!v.city) ctx.addIssue({ code: "custom", path: ["city"], message: "Enter your town or city." });
    if (!v.state) ctx.addIssue({ code: "custom", path: ["state"], message: "Choose your state." });
  });

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O or 1/I, which are easy to mix up
const orderNumber = () => `IDGM-${Array.from({ length: 7 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

export type PlaceOrderResult = { ok: true; url: string } | (Fail & { field?: string; changed?: boolean });

export async function placeOrder(input: z.input<typeof orderSchema>): Promise<PlaceOrderResult> {
  // Orders need an account. The checkout page already sends visitors to log in; this stops anyone calling it directly.
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in to place your order. Your cart will be kept." };
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue?.message ?? "Check the form.", field: issue?.path[0] ? String(issue.path[0]) : undefined };
  }
  if (!(await allow("order", 15, 30))) return { ok: false, error: TOO_MANY };
  const v = parsed.data;
  const [quote, bank] = await Promise.all([quoteCart(v), getBankDetails()]);
  if (!quote.items.length) return { ok: false, error: "Your cart is empty.", changed: true };
  if (v.method === "PICKUP" && !quote.pickup) return { ok: false, error: "Collection isn't available right now. Please choose delivery." };
  if (quote.deliveryKobo === null) return { ok: false, error: "Choose your state.", field: "state" };
  if (quote.totalKobo > MAX_ORDER_KOBO) return { ok: false, error: "This order is too big to pay for online. Please contact us for a wholesale quote." };
  if (quote.couponError) return { ok: false, error: quote.couponError, field: "coupon", changed: true };
  if (quote.totalKobo !== v.shownTotalKobo) return { ok: false, error: "A price or quantity has just changed. Please check the new total, then order again.", changed: true };
  if (quote.totalKobo < 10_000) return { ok: false, error: "The smallest order we can take online is ₦100." };
  if (v.payBy === "PAYSTACK" && !paystackConfigured()) return { ok: false, error: "Card payment isn't available right now. Please choose bank transfer." };
  if (v.payBy === "BANK_TRANSFER" && !bank) return { ok: false, error: "Bank transfer isn't available right now. Please pay by card." };

  const delivery = v.method === "DELIVERY";
  const order = await db.order.create({
    data: {
      number: orderNumber(),
      key: randomBytes(18).toString("base64url"),
      userId: user.id,
      name: v.name,
      email: v.email,
      phone: v.phone,
      note: v.note || null,
      method: v.method,
      address: delivery ? v.address : null,
      city: delivery ? v.city : null,
      state: delivery ? v.state : null,
      subtotalKobo: quote.subtotalKobo,
      discountKobo: quote.discountKobo,
      deliveryKobo: quote.deliveryKobo,
      totalKobo: quote.totalKobo,
      couponId: quote.coupon?.id ?? null,
      couponCode: quote.coupon?.code ?? null,
      items: { create: quote.items.map((i) => ({ productId: i.id, name: i.name, sku: i.sku, unit: i.unit, image: i.image, priceKobo: i.priceKobo, quantity: i.qty })) },
      events: { create: { status: "AWAITING_PAYMENT" } },
    },
  });

  if (v.payBy === "BANK_TRANSFER" && bank) {
    sendLater(emails.orderAwaitingTransfer(order, bank));
    return { ok: true, url: orderPath(order) };
  }
  try {
    return { ok: true, url: await startPaystack(order) };
  } catch (e) {
    // The order is saved, and its page offers another try.
    console.error("Paystack initialize failed", e);
    return { ok: true, url: `${orderPath(order)}&status=unreachable` };
  }
}

async function startPaystack(order: { id: string; number: string; email: string; totalKobo: number }) {
  const reference = newReference("PSK");
  await db.payment.create({ data: { reference, provider: "PAYSTACK", amountKobo: order.totalKobo, orderId: order.id } });
  try {
    const init = await initializeTransaction({
      email: order.email,
      amountKobo: order.totalKobo,
      reference,
      callbackUrl: `${appUrl}/api/paystack/callback`,
      metadata: { order: order.number },
    });
    return init.authorization_url;
  } catch (e) {
    await db.payment.update({ where: { reference }, data: { state: "FAILED" } });
    throw e;
  }
}

const NOT_FOUND = "We couldn't find that order.";
const checkingTransfer = (o: { payments: { provider: string; state: string }[] }) => o.payments.some((p) => p.provider === "BANK_TRANSFER" && p.state === "PENDING");

/** "Pay by card" on an order that hasn't been paid yet. */
export async function payOrder(number: string, key: string | null): Promise<{ ok: true; url: string } | Fail> {
  const order = await getCustomerOrder(number, key);
  if (!order) return { ok: false, error: NOT_FOUND };
  if (order.status !== "AWAITING_PAYMENT") return { ok: false, error: "This order doesn't need paying for." };
  if (checkingTransfer(order)) return { ok: false, error: "We're already checking a bank transfer for this order." };
  if (!paystackConfigured()) return { ok: false, error: "Card payment isn't available right now. Please pay by bank transfer." };
  const stock = await db.product.findMany({ where: { id: { in: order.items.flatMap((i) => i.productId ?? []) } }, select: { id: true, stock: true } });
  const short = order.items.find((i) => (stock.find((r) => r.id === i.productId)?.stock ?? 0) < i.quantity);
  if (short) return { ok: false, error: `${short.name} has run low since you ordered. Please contact us before paying.` };
  try {
    return { ok: true, url: await startPaystack(order) };
  } catch (e) {
    console.error("Paystack initialize failed", e);
    return { ok: false, error: "We couldn't reach Paystack. Please try again in a moment." };
  }
}

/** A one-time address to upload a transfer receipt to. No account needed: the order's secret link is the pass. */
export async function requestReceiptUpload(number: string, key: string | null, file: { type: string; size: number }): Promise<{ ok: true; key: string; target: UploadTarget } | Fail> {
  const order = await getCustomerOrder(number, key);
  if (!order) return { ok: false, error: NOT_FOUND };
  if (!(await allow("receipt", 20, 30))) return { ok: false, error: TOO_MANY };
  const rules = UPLOAD_RULES.receipt;
  if (!(rules.types as readonly string[]).includes(file.type)) return { ok: false, error: "Upload a photo or PDF of the receipt." };
  if (!(file.size > 0) || file.size > rules.maxBytes) return { ok: false, error: "That file is too big. The limit is 5 MB." };
  try {
    const stored = newKey("receipt", order.id, file.type);
    return { ok: true, key: stored, target: await uploadTarget(stored, file.type, rules.maxBytes) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "The upload didn't work." };
  }
}

const transferSchema = z.object({
  senderName: z.string().trim().min(2, "Enter the name on the account you paid from.").max(120),
  bankRef: z.string().trim().min(4, "Enter the transfer reference or session ID from your bank receipt.").max(80),
  receipt: z.string().max(200).optional(),
});

export async function submitTransfer(number: string, key: string | null, input: z.input<typeof transferSchema>): Promise<{ ok: true } | Fail> {
  const parsed = transferSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const order = await getCustomerOrder(number, key);
  if (!order) return { ok: false, error: NOT_FOUND };
  if (order.status !== "AWAITING_PAYMENT") return { ok: false, error: "This order doesn't need paying for." };
  if (checkingTransfer(order)) return { ok: false, error: "We're already checking a transfer for this order." };
  if (!(await allow("transfer", 10, 30))) return { ok: false, error: TOO_MANY };

  // One bank receipt can only ever pay for one order.
  const bankRef = parsed.data.bankRef.toUpperCase().replace(/\s+/g, "");
  const reused = await db.payment.findFirst({ where: { bankRef, state: { in: ["PENDING", "SUCCESS", "REFUNDED"] } }, select: { id: true } });
  if (reused) return { ok: false, error: "That transfer reference has already been used. Contact us if this is a mistake." };
  if (parsed.data.receipt) {
    try {
      await verifyUpload(parsed.data.receipt, "receipt", order.id);
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "The receipt upload didn't work." };
    }
  }
  await db.payment.create({
    data: {
      reference: newReference("TRF"),
      provider: "BANK_TRANSFER",
      amountKobo: order.totalKobo,
      orderId: order.id,
      senderName: parsed.data.senderName,
      bankRef,
      proofKey: parsed.data.receipt || null,
    },
  });
  notifyTeam("ADMIN", `Check a transfer for ${order.number}`, `${order.name} says they've paid for order ${order.number} by bank transfer (reference ${bankRef}).`, `/admin/orders/${order.id}`);
  refresh();
  return { ok: true };
}

/** "Find my order": needs both the order number and the email it was placed with. */
export async function findOrder(input: { number: string; email: string }): Promise<{ ok: true; url: string } | Fail> {
  if (!(await allow("find-order", 10, 15))) return { ok: false, error: TOO_MANY };
  const typed = String(input.number ?? "").trim().toUpperCase().slice(0, 24);
  const email = String(input.email ?? "").trim().toLowerCase().slice(0, 160);
  const order = await db.order.findUnique({ where: { number: typed.startsWith("IDGM-") ? typed : `IDGM-${typed}` }, select: { number: true, key: true, email: true } });
  if (!order || order.email !== email) return { ok: false, error: "We couldn't find an order with that number and email. Check both and try again." };
  return { ok: true, url: orderPath(order) };
}
