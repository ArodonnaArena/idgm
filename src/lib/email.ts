import "server-only";
import { after } from "next/server";
import { appUrl } from "@/lib/app-url";
import { formatKobo } from "@/lib/format";

/* ───────────── Sending ─────────────
 * Production: Resend (set RESEND_API_KEY and EMAIL_FROM, from a domain verified in Resend).
 * Development without a key: the email is printed to the server log, links included, so flows can be tested. */

type Email = { to: string | string[]; subject: string; html: string; text: string };

export async function sendEmail(email: Email): Promise<boolean> {
  const to = Array.isArray(email.to) ? email.to : [email.to];
  if (!to.length) return false;
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV === "production") {
      // Never log the text here: it can hold a password reset link.
      console.error(`Email not sent, RESEND_API_KEY is missing: ${email.subject}`);
      return false;
    }
    console.log(`\n[email not sent: no RESEND_API_KEY] to ${to.join(", ")}\n   Subject: ${email.subject}\n${email.text.replace(/^/gm, "   ")}\n`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "IDGM Universal <onboarding@resend.dev>", to, subject: email.subject, html: email.html, text: email.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error("Email failed:", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (e) {
    console.error("Email failed:", e);
    return false;
  }
}

/** Sends after the response is on its way, so a slow or failing email never holds up (or breaks) the page. */
export function sendLater(email: Email | Promise<Email | null> | null) {
  after(async () => {
    const e = await email;
    if (e) await sendEmail(e);
  });
}

/* ───────────── Layout ───────────── */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Block = { p: string } | { quote: string } | { button: { label: string; href: string } } | { small: string };

/** Builds an HTML email (tables and inline styles, which every mail app understands) and a plain-text copy. */
function compose(to: string | string[], subject: string, heading: string, blocks: Block[]): Email {
  const htmlBlocks = blocks
    .map((b) => {
      if ("p" in b) return `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#2b2a24">${esc(b.p)}</p>`;
      if ("quote" in b)
        return `<div style="margin:0 0 16px;padding:14px 16px;background:#f7f2e6;border-radius:8px;font-size:15px;line-height:1.7;color:#2b2a24;white-space:pre-line">${esc(b.quote)}</div>`;
      if ("small" in b) return `<p style="margin:16px 0 0;font-size:13px;line-height:1.5;color:#6f6a5c">${esc(b.small)}</p>`;
      return `<p style="margin:24px 0"><a href="${esc(b.button.href)}" style="display:inline-block;background:#12372A;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 22px;border-radius:8px">${esc(b.button.label)}</a></p>`;
    })
    .join("");
  const html = `<!doctype html><html><body style="margin:0;background:#f7f2e6;font-family:Segoe UI,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f2e6;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td style="background:#12372A;padding:20px 28px;font-size:18px;font-weight:700;color:#F3C64E">IDGM Universal</td></tr>
<tr><td style="padding:28px"><h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#12372A">${esc(heading)}</h1>${htmlBlocks}</td></tr>
<tr><td style="padding:16px 28px 24px;border-top:1px solid #ece5d4;font-size:12px;color:#6f6a5c">IDGM Universal Limited · <a href="${appUrl}" style="color:#6f6a5c">${esc(appUrl.replace(/^https?:\/\//, ""))}</a></td></tr>
</table></td></tr></table></body></html>`;
  const text = [heading, "", ...blocks.map((b) => ("p" in b ? b.p : "quote" in b ? b.quote : "small" in b ? b.small : `${b.button.label}: ${b.button.href}`)), "", "IDGM Universal Limited"].join("\n");
  return { to, subject, html, text };
}

const first = (name: string) => name.split(" ")[0] || name;

/* ───────────── Messages ───────────── */

type OrderMail = { number: string; key: string; name: string; email: string; method: "DELIVERY" | "PICKUP"; totalKobo: number };
const orderUrl = (o: OrderMail) => `${appUrl}/order/${o.number}?key=${o.key}`;

export const emails = {
  passwordReset: (user: { email: string; name: string }, url: string) =>
    compose(user.email, "Reset your password", `Reset your password, ${first(user.name)}`, [
      { p: "Someone (hopefully you) asked to reset the password for your IDGM Universal account. The link works for one hour." },
      { button: { label: "Choose a new password", href: url } },
      { small: "If you didn't ask for this, ignore this email. Your password stays the same." },
    ]),

  orderAwaitingTransfer: (o: OrderMail, bank: { bankName: string; accountName: string; accountNumber: string }) =>
    compose(o.email, `Order ${o.number}: how to pay`, "Your order is saved", [
      { p: `Hi ${first(o.name)}, to confirm order ${o.number}, transfer ${formatKobo(o.totalKobo)} to:` },
      { quote: `${bank.bankName}\n${bank.accountNumber}\n${bank.accountName}` },
      { p: `Use ${o.number} as the transfer description. Then open your order and tell us you've paid.` },
      { button: { label: "Open my order", href: orderUrl(o) } },
    ]),

  orderPaid: (o: OrderMail & { items: { name: string; quantity: number; priceKobo: number }[]; deliveryKobo: number; discountKobo: number }) =>
    compose(o.email, `Payment received for ${o.number}`, "Thank you, we've got your payment", [
      { p: `Hi ${first(o.name)}, we're preparing order ${o.number}.` },
      {
        quote: [
          ...o.items.map((i) => `${i.quantity} × ${i.name}: ${formatKobo(i.priceKobo * i.quantity)}`),
          ...(o.discountKobo ? [`Discount: −${formatKobo(o.discountKobo)}`] : []),
          ...(o.method === "DELIVERY" ? [`Delivery: ${o.deliveryKobo ? formatKobo(o.deliveryKobo) : "free"}`] : []),
          `Total paid: ${formatKobo(o.totalKobo)}`,
        ].join("\n"),
      },
      { p: o.method === "PICKUP" ? "We'll email you when it's ready to collect." : "We'll email you when it's on its way." },
      { button: { label: "Follow my order", href: orderUrl(o) } },
    ]),

  orderSent: (o: OrderMail, note: string | null) => {
    const what = o.method === "PICKUP" ? "ready to collect" : "on its way";
    return compose(o.email, `Order ${o.number} is ${what}`, `Your order is ${what}`, [
      { p: `Hi ${first(o.name)}, order ${o.number} is ${what}.` },
      ...(note ? [{ quote: note }] : []),
      { button: { label: "Follow my order", href: orderUrl(o) } },
    ]);
  },

  orderCancelled: (o: OrderMail, reason: string, wasPaid: boolean) =>
    compose(o.email, `Order ${o.number} was cancelled`, "Your order was cancelled", [
      { p: `Hi ${first(o.name)}, we've cancelled order ${o.number}.` },
      { quote: reason },
      ...(wasPaid ? [{ p: "You've paid for this order, so we'll arrange your refund." }] : []),
      { button: { label: "See the order", href: orderUrl(o) } },
    ]),

  transferRejected: (o: OrderMail, reason: string) =>
    compose(o.email, `We couldn't confirm your transfer for ${o.number}`, "We couldn't confirm your transfer", [
      { p: `Hi ${first(o.name)}, we checked your transfer for order ${o.number}:` },
      { quote: reason },
      { p: "Your order is still saved. You can send the details again, or pay by card." },
      { button: { label: "Open my order", href: orderUrl(o) } },
    ]),

  /** Something is waiting in the admin area. */
  teamAlert: (to: string[], subject: string, line: string, path: string) => compose(to, subject, subject, [{ p: line }, { button: { label: "Open the admin area", href: `${appUrl}${path}` } }]),
};
