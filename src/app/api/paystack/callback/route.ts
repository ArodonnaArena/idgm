import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { notifyOrderPaid } from "@/lib/notify";
import { orderPath } from "@/lib/orders";
import { fulfilPaystackPayment } from "@/lib/payments";
import { verifyTransaction } from "@/lib/paystack";

/** Paystack sends the buyer back here. We confirm with Paystack's API before marking anything paid. */
export async function GET(request: NextRequest) {
  const reference = request.nextUrl.searchParams.get("reference") ?? request.nextUrl.searchParams.get("trxref");
  const payment = reference ? await db.payment.findUnique({ where: { reference }, select: { order: { select: { number: true, key: true } } } }) : null;
  if (!reference || !payment) return NextResponse.redirect(new URL("/track", request.url));
  const to = (status: string) => NextResponse.redirect(new URL(`${orderPath(payment.order)}&status=${status}`, request.url));
  try {
    const result = await fulfilPaystackPayment(await verifyTransaction(reference));
    if (result.ok) {
      if (!result.alreadyDone) notifyOrderPaid(result.orderId);
      return to("paid");
    }
    console.warn("Paystack payment not accepted", reference, result.reason);
    return to("failed");
  } catch (e) {
    console.error("Paystack verify failed", reference, e);
    return to("checking");
  }
}
