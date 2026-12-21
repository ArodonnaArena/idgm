import type { Metadata } from "next";
import Link from "next/link";
import { Policy } from "@/components/site/policy";

export const metadata: Metadata = { title: "Returns and refunds" };

export default function Page() {
  return (
    <Policy title="Returns and refunds">
      <h2>If something is wrong</h2>
      <p>If your order arrives damaged, spoiled, incomplete or not as described, <Link href="/contact">tell us</Link> within 48 hours and send a photo. We&apos;ll replace it or refund you, and pay for the return.</p>
      <h2>If you change your mind</h2>
      <ul>
        <li>Kitchenware: return it within 7 days, unused and in its packaging. You pay for the return.</li>
        <li>Food and farm produce: we can&apos;t take it back once it has been delivered, unless something is wrong with it.</li>
      </ul>
      <h2>Cancelling</h2>
      <p>You can cancel for a full refund until your order is sent out.</p>
      <h2>How refunds are paid</h2>
      <p>We refund the card or bank account you paid from. Your bank may take up to 10 working days to show it.</p>
    </Policy>
  );
}
