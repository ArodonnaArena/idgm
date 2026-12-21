"use client";

import Link from "next/link";
import { Trash2Icon } from "lucide-react";
import { ProductPhoto } from "@/components/shop/product-card";
import { Quantity } from "@/components/shop/quantity";
import { Button, buttonVariants } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { cart, useCart, useHydrated, useQuote } from "@/lib/cart";
import { formatKobo } from "@/lib/format";

export function Notices({ items }: { items: string[] }) {
  return items.length ? (
    <ul role="status" className="space-y-1 rounded-lg bg-accent px-4 py-3 text-accent-foreground">{items.map((n) => <li key={n}>{n}</li>)}</ul>
  ) : null;
}

export function EmptyCart({ notices = [] }: { notices?: string[] }) {
  return (
    <div className="mt-8 space-y-4">
      <Notices items={notices} />
      <div className="rounded-lg bg-muted px-6 py-16 text-center">
        <p className="text-lg font-semibold">Your cart is empty</p>
        <Link href="/shop" className={buttonVariants({ size: "lg", className: "mt-5" })}>Go to the shop</Link>
      </div>
    </div>
  );
}

export function QuoteFailed({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="mt-8 rounded-lg bg-destructive/10 px-6 py-8 text-center">
      <p className="font-semibold">We couldn&apos;t load your cart</p>
      <p className="text-muted-foreground">Check your connection and try again. Your items are safe.</p>
      <Button className="mt-4" onClick={retry}>Try again</Button>
    </div>
  );
}

export function CartView() {
  const ready = useHydrated();
  const lines = useCart();
  const { quote, updating, failed, reload } = useQuote(lines, { method: "DELIVERY" });
  if (failed && lines.length) return <QuoteFailed retry={reload} />;
  if (ready && !lines.length) return <EmptyCart notices={quote?.notices} />;
  if (!ready || !quote) return <div aria-busy="true" aria-label="Loading your cart" className="mt-8 h-72 animate-pulse rounded-lg bg-muted" />;

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_20rem]">
      <div>
        <Notices items={quote.notices} />
        <ul className="divide-y border-b">
          {quote.items.map((i) => {
            const qty = lines.find((l) => l.id === i.id)?.qty;
            if (!qty) return null;
            return (
              <li key={i.id} className="flex gap-4 py-5">
                <div className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-muted"><ProductPhoto src={i.image} alt="" sizes="96px" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-4">
                    <div>
                      <Link href={`/shop/${i.slug}`} className="font-semibold underline-offset-4 hover:underline">{i.name}</Link>
                      <p className="text-sm text-muted-foreground">{i.unit ? `${i.unit}, ` : ""}{formatKobo(i.priceKobo)} each</p>
                    </div>
                    <p className="font-semibold tabular-nums">{formatKobo(i.priceKobo * qty)}</p>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <Quantity value={qty} max={i.stock} onChange={(n) => cart.set(i.id, n)} label={`Quantity of ${i.name}`} />
                    <Button variant="ghost" size="icon-lg" aria-label={`Remove ${i.name}`} onClick={() => cart.set(i.id, 0)}><Trash2Icon /></Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <aside className="h-fit rounded-lg bg-secondary p-6 lg:sticky lg:top-24">
        <p className="flex justify-between text-xl font-bold"><span>Subtotal</span><span className={`tabular-nums ${updating ? "opacity-40" : ""}`}>{formatKobo(quote.subtotalKobo)}</span></p>
        <p className="mt-2 text-sm text-muted-foreground">
          {quote.freeOverKobo > quote.subtotalKobo ? `Spend ${formatKobo(quote.freeOverKobo - quote.subtotalKobo)} more for free delivery. ` : ""}
          You&apos;ll see the delivery price at checkout.
        </p>
        <CheckoutLink />
        <Link href="/shop" className="mt-4 block text-center font-medium text-primary underline-offset-4 hover:underline">Keep shopping</Link>
      </aside>
    </div>
  );
}

/** Checking out needs an account. Guests are told before they press the button, and the log-in and
 *  sign-up pages bring them back to checkout afterwards. The cart stays in this browser throughout. */
function CheckoutLink() {
  const { data, isPending } = useSession();
  if (isPending || data) return <Link href="/checkout" className={buttonVariants({ size: "lg", className: "mt-5 w-full" })}>Check out</Link>;
  return (
    <div className="mt-5">
      <Link href="/login?next=/checkout" className={buttonVariants({ size: "lg", className: "w-full" })}>Log in to check out</Link>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        New here?{" "}
        <Link href="/signup?next=/checkout" className="font-medium text-primary underline underline-offset-4">Create an account</Link>
        . Your cart will be kept.
      </p>
    </div>
  );
}
