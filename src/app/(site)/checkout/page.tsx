import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { db } from "@/lib/db";
import { paystackConfigured } from "@/lib/paystack";
import { requireUser } from "@/lib/session";
import { getBankDetails } from "@/lib/settings";

export const metadata: Metadata = { title: "Check out", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl font-bold">Check out</h1>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-lg bg-muted" />}><Checkout /></Suspense>
    </div>
  );
}

/** Checking out needs an account, so every order belongs to someone who can see it under "My orders".
 *  Anyone not logged in is sent to log in (or sign up), and comes straight back here with their cart intact. */
async function Checkout() {
  const user = await requireUser("/checkout");
  const [bank, last] = await Promise.all([
    getBankDetails(),
    db.order.findFirst({ where: { userId: user.id, method: "DELIVERY" }, orderBy: { createdAt: "desc" }, select: { phone: true, address: true, city: true, state: true } }),
  ]);
  return (
    <CheckoutForm
      card={paystackConfigured()}
      bank={!!bank}
      initial={{ name: user.name, email: user.email, phone: user.phone ?? last?.phone ?? "", address: last?.address ?? "", city: last?.city ?? "", state: last?.state ?? "" }}
    />
  );
}
