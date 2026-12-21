import { NextResponse, type NextRequest } from "next/server";
import { validWebhookSignature, verifyTransaction } from "@/lib/paystack";
import { notifyOrderPaid } from "@/lib/notify";
import { fulfilPaystackPayment } from "@/lib/payments";

/**
 * Paystack's server-to-server notice. Set this URL in the Paystack dashboard:
 *   https://<your-domain>/api/paystack/webhook
 * The signature proves the message is from Paystack; we still re-check the transaction with Paystack's API.
 */
export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (!validWebhookSignature(raw, request.headers.get("x-paystack-signature"))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }
  let event: { event?: string; data?: { reference?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad body" }, { status: 400 });
  }
  if (event.event === "charge.success" && event.data?.reference) {
    try {
      const tx = await verifyTransaction(event.data.reference);
      const result = await fulfilPaystackPayment(tx);
      if (!result.ok) console.warn("Webhook payment not accepted", event.data.reference, result.reason);
      else if (!result.alreadyDone) notifyOrderPaid(result.orderId);
    } catch (e) {
      console.error("Webhook verify failed", event.data.reference, e);
      // A non-2xx reply makes Paystack retry later.
      return NextResponse.json({ error: "verify failed" }, { status: 502 });
    }
  }
  return NextResponse.json({ received: true });
}
