"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { CreditCardIcon, LandmarkIcon, Loader2Icon, StoreIcon, TruckIcon } from "lucide-react";
import { EmptyCart, Notices, QuoteFailed } from "@/components/shop/cart-view";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { placeOrder } from "@/lib/actions/checkout";
import { cart, useCart, useHydrated, useQuote } from "@/lib/cart";
import { stateLabel, states } from "@/lib/company";
import { formatKobo } from "@/lib/format";

type Props = {
  card: boolean;
  bank: boolean;
  initial: { name: string; email: string; phone: string; address: string; city: string; state: string };
};

const choice = "flex cursor-pointer gap-3 rounded-lg border border-input p-4 has-checked:border-primary has-checked:bg-secondary has-focus-visible:ring-3 has-focus-visible:ring-ring/40";
const selectField = "h-11 w-full rounded-lg border border-input bg-background px-3 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30";

export function CheckoutForm({ card, bank, initial }: Props) {
  const ready = useHydrated();
  const lines = useCart();
  const [method, setMethod] = useState<"DELIVERY" | "PICKUP">("DELIVERY");
  const [state, setState] = useState(initial.state);
  const [coupon, setCoupon] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [pending, start] = useTransition();
  const { quote, updating, failed, reload } = useQuote(lines, { method, state, coupon });

  if (leaving)
    return (
      <p role="status" className="mt-10 flex items-center gap-3 text-lg">
        <Loader2Icon className="animate-spin" /> Taking you to the next step
      </p>
    );
  if (failed && lines.length) return <QuoteFailed retry={reload} />;
  if (ready && !lines.length) return <EmptyCart notices={quote?.notices} />;
  if (!ready || !quote) return <div aria-busy="true" aria-label="Loading" className="mt-8 h-96 animate-pulse rounded-lg bg-muted" />;

  const bad = (f: string) => (error?.field === f ? { "aria-invalid": true, "aria-describedby": "checkout-error" } : {});
  const applyCode = () => {
    setError(null);
    setCoupon(code.trim().toUpperCase());
  };
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "");
    setError(null);
    start(async () => {
      const res = await placeOrder({
        lines: quote.items.map((i) => ({ id: i.id, qty: i.qty })),
        method,
        state: (state || undefined) as (typeof states)[number] | undefined,
        coupon: coupon || undefined,
        name: s("name"),
        email: s("email"),
        phone: s("phone"),
        address: s("address"),
        city: s("city"),
        note: s("note"),
        payBy: s("payBy") as "PAYSTACK" | "BANK_TRANSFER",
        shownTotalKobo: quote.totalKobo,
      }).catch(() => ({ ok: false as const, error: "We couldn't place your order. Check your connection and try again.", field: undefined, changed: false }));
      if (res.ok) {
        setLeaving(true);
        cart.clear();
        window.location.assign(res.url);
        return;
      }
      setError({ text: res.error, field: res.field });
      if (res.changed) reload();
      if (res.field) document.getElementById(`co-${res.field}`)?.focus();
    });
  };

  return (
    <form onSubmit={submit} className="mt-8 grid gap-10 lg:grid-cols-[1fr_23rem] lg:gap-14">
      <div className="space-y-10">
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Your details</h2>
          <div className="space-y-2">
            <Label htmlFor="co-name">Full name</Label>
            <Input id="co-name" name="name" autoComplete="name" required minLength={2} defaultValue={initial.name} className="h-11" {...bad("name")} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="co-email">Email</Label>
              <Input id="co-email" name="email" type="email" autoComplete="email" required defaultValue={initial.email} className="h-11" {...bad("email")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="co-phone">Phone</Label>
              <Input id="co-phone" name="phone" type="tel" autoComplete="tel" required defaultValue={initial.phone} className="h-11" {...bad("phone")} />
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Getting it to you</h2>
          {quote.pickup ? (
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="sr-only">Delivery or collection</legend>
              <label className={choice}>
                <input type="radio" name="method" checked={method === "DELIVERY"} onChange={() => setMethod("DELIVERY")} className="mt-1 size-4 shrink-0 accent-primary" />
                <span>
                  <span className="flex items-center gap-2 font-semibold">
                    <TruckIcon className="size-5" /> Deliver it
                  </span>
                  <span className="text-sm text-muted-foreground">The price depends on your state and the weight.</span>
                </span>
              </label>
              <label className={choice}>
                <input type="radio" name="method" checked={method === "PICKUP"} onChange={() => setMethod("PICKUP")} className="mt-1 size-4 shrink-0 accent-primary" />
                <span>
                  <span className="flex items-center gap-2 font-semibold">
                    <StoreIcon className="size-5" /> I&apos;ll collect it
                  </span>
                  <span className="text-sm text-muted-foreground">Free. {quote.pickupNote}</span>
                </span>
              </label>
            </fieldset>
          ) : null}
          {method === "DELIVERY" ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="co-address">Street address</Label>
                <Input id="co-address" name="address" autoComplete="street-address" required defaultValue={initial.address} className="h-11" {...bad("address")} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="co-city">Town or city</Label>
                  <Input id="co-city" name="city" autoComplete="address-level2" required defaultValue={initial.city} className="h-11" {...bad("city")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="co-state">State</Label>
                  <select id="co-state" required value={state} onChange={(e) => setState(e.target.value)} autoComplete="address-level1" className={selectField} {...bad("state")}>
                    <option value="">Choose a state</option>
                    {states.map((s) => (
                      <option key={s} value={s}>
                        {stateLabel(s)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="co-note">Note for us (optional)</Label>
            <Textarea id="co-note" name="note" rows={2} maxLength={500} placeholder={method === "DELIVERY" ? "A landmark, or a good time to deliver" : "When you'd like to collect"} />
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Payment</h2>
          {card || bank ? (
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="sr-only">How to pay</legend>
              {card ? (
                <label className={choice}>
                  <input type="radio" name="payBy" value="PAYSTACK" defaultChecked className="mt-1 size-4 shrink-0 accent-primary" />
                  <span>
                    <span className="flex items-center gap-2 font-semibold">
                      <CreditCardIcon className="size-5" /> Pay online
                    </span>
                    <span className="text-sm text-muted-foreground">Card, bank or USSD on Paystack&apos;s secure page.</span>
                  </span>
                </label>
              ) : null}
              {bank ? (
                <label className={choice}>
                  <input type="radio" name="payBy" value="BANK_TRANSFER" defaultChecked={!card} className="mt-1 size-4 shrink-0 accent-primary" />
                  <span>
                    <span className="flex items-center gap-2 font-semibold">
                      <LandmarkIcon className="size-5" /> Bank transfer
                    </span>
                    <span className="text-sm text-muted-foreground">You&apos;ll see our account next. We check each transfer by hand.</span>
                  </span>
                </label>
              ) : null}
            </fieldset>
          ) : (
            <p role="alert" className="rounded-lg bg-accent px-4 py-3 text-accent-foreground">
              We can&apos;t take payments online right now. Please{" "}
              <Link href="/contact" className="font-medium underline">
                contact us
              </Link>{" "}
              to order.
            </p>
          )}
        </section>
      </div>

      <aside className="h-fit space-y-4 rounded-lg bg-secondary p-6 lg:sticky lg:top-24">
        <h2 className="text-xl font-bold">Your order</h2>
        <Notices items={quote.notices} />
        <ul className="space-y-2">
          {quote.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4">
              <span>
                {i.qty} × {i.name}
              </span>
              <span className="tabular-nums">{formatKobo(i.priceKobo * i.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="border-t pt-4">
          <Label htmlFor="co-coupon">Discount code</Label>
          <div className="mt-2 flex gap-2">
            <Input
              id="co-coupon"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                applyCode();
              }}
              autoComplete="off"
              className="h-10 bg-background uppercase"
              {...bad("coupon")}
            />
            <Button type="button" variant="outline" className="h-10" onClick={applyCode}>
              Apply
            </Button>
          </div>
          {quote.couponError ? (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {quote.couponError}{" "}
              <button
                type="button"
                className="font-medium underline"
                onClick={() => {
                  setCode("");
                  setCoupon("");
                }}
              >
                Remove it
              </button>
            </p>
          ) : quote.coupon ? (
            <p role="status" className="mt-2 text-sm font-medium text-success">
              {quote.coupon.code}: {quote.coupon.label}
            </p>
          ) : null}
        </div>
        <dl className={`space-y-1.5 border-t pt-4 tabular-nums ${updating ? "opacity-50" : ""}`}>
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatKobo(quote.subtotalKobo)}</dd>
          </div>
          {quote.discountKobo ? (
            <div className="flex justify-between text-success">
              <dt>Discount</dt>
              <dd>−{formatKobo(quote.discountKobo)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-4">
            <dt>
              {method === "PICKUP" ? "Collection" : "Delivery"}
              {quote.deliveryEta ? <span className="block text-sm text-muted-foreground">{quote.deliveryEta}</span> : null}
            </dt>
            <dd>{quote.deliveryKobo === null ? "Choose a state" : quote.deliveryKobo ? formatKobo(quote.deliveryKobo) : "Free"}</dd>
          </div>
          <div className="mt-3 flex justify-between border-t pt-3 text-xl font-bold">
            <dt>Total</dt>
            <dd data-testid="total">{formatKobo(quote.totalKobo)}</dd>
          </div>
        </dl>
        {error ? (
          <p id="checkout-error" role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error.text}
          </p>
        ) : null}
        <Button type="submit" size="lg" className="w-full" disabled={pending || updating || !(card || bank) || !!quote.couponError}>
          {pending ? <Loader2Icon className="animate-spin" /> : null} Place order
        </Button>
        <p className="text-xs text-muted-foreground">
          By ordering you accept our{" "}
          <Link href="/terms" className="underline">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/refunds" className="underline">
            returns policy
          </Link>
          .
        </p>
      </aside>
    </form>
  );
}
