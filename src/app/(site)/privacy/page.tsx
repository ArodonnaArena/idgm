import type { Metadata } from "next";
import Link from "next/link";
import { Policy } from "@/components/site/policy";
import { company } from "@/lib/company";

export const metadata: Metadata = { title: "Privacy" };

export default function Page() {
  return (
    <Policy title="Privacy">
      <p>{company.legalName} (RC {company.rc}) runs this website. This page says what we collect about you and why.</p>
      <h2>What we collect</h2>
      <ul>
        <li>When you order: your name, email, phone number, delivery address and what you bought.</li>
        <li>When you pay by bank transfer: the sender name, the bank reference and any receipt you upload.</li>
        <li>When you message us: your contact details and what you write.</li>
        <li>When you make an account: your name, email and a scrambled copy of your password, which we can&apos;t read.</li>
        <li>When you log in: your IP address and browser type, to protect your account.</li>
      </ul>
      <h2>Card payments</h2>
      <p>Paystack handles card payments on its own pages. Your card number never reaches us.</p>
      <h2>What we use it for</h2>
      <p>To deliver orders, arrange viewings, answer messages, prevent fraud and keep the records the law asks of a business. We don&apos;t sell your details.</p>
      <h2>Who else sees it</h2>
      <p>Only the companies that help us do the work above: the services that host this website, its database and files, Paystack for payments, our email provider, and the courier who brings your order.</p>
      <h2>Cookies and your cart</h2>
      <p>We only use cookies to keep you logged in. Your cart is saved in your own browser. There are no advertising or tracking cookies.</p>
      <h2>Your rights</h2>
      <p>Under the Nigeria Data Protection Act you can ask to see, correct or delete what we hold about you. <Link href="/contact">Contact us</Link> and we&apos;ll deal with it. We may have to keep order and payment records for tax purposes.</p>
    </Policy>
  );
}
