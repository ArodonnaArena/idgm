import type { Metadata } from "next";
import Link from "next/link";
import { Policy } from "@/components/site/policy";
import { company } from "@/lib/company";

export const metadata: Metadata = { title: "Terms" };

export default function Page() {
  return (
    <Policy title="Terms">
      <p>These terms apply when you use this website or buy from {company.legalName} (RC {company.rc}).</p>
      <h2>Orders and prices</h2>
      <ul>
        <li>Prices are in naira. You see the full total, with delivery, before you pay.</li>
        <li>Your order is confirmed when we receive your payment.</li>
        <li>We don&apos;t hold stock for unpaid orders. If something sells out before we get your payment, we&apos;ll offer you a replacement, a wait or a refund.</li>
        <li>If we list something at an obviously wrong price, we may cancel the order and refund you in full.</li>
      </ul>
      <h2>Delivery and collection</h2>
      <p>Delivery times are estimates. Please check your goods when they arrive, and tell us quickly if anything is wrong. Our <Link href="/refunds">returns page</Link> explains what happens next.</p>
      <h2>Property</h2>
      <p>Property details are a guide, and don&apos;t form part of a contract. Inspect the property and have a lawyer check its documents before you pay. Any sale or tenancy has its own written agreement.</p>
      <h2>Your account</h2>
      <p>Keep your password to yourself. We may close accounts used for fraud or to disrupt the site.</p>
      <h2>Law</h2>
      <p>Nigerian law applies. Nothing here takes away rights you have as a consumer.</p>
    </Policy>
  );
}
