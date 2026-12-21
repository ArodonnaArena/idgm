"use client";

import { useState, useTransition } from "react";
import { Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { Field, selectClass } from "@/components/console/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveBank, saveContact, saveDelivery } from "@/lib/actions/admin-settings";
import { stateLabel, states } from "@/lib/company";

type Result = { ok: true; message?: string } | { ok: false; error: string };
type Rate = { key: number; state: string; fee: string; eta: string };
type Props = {
  paystack: boolean; emailOn: boolean;
  contact: { email: string; phone: string; whatsapp: string; address: string; hours: string };
  bank: { bankName: string; accountName: string; accountNumber: string };
  delivery: { otherFee: string; otherEta: string; includedKg: number; extraKg: string; freeOver: string; pickup: boolean; pickupNote: string; rates: Omit<Rate, "key">[] };
};

function Section({ title, hint, children, save }: { title: string; hint?: string; children: React.ReactNode; save: (get: (k: string) => string, f: FormData) => Promise<Result> }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="space-y-5 rounded-lg border p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setError(null);
        start(async () => {
          const r = await save((k) => String(f.get(k) ?? ""), f);
          if (r.ok) toast.success(r.message);
          else setError(r.error);
        });
      }}
    >
      <div><h2 className="text-xl font-bold">{title}</h2>{hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}</div>
      {children}
      {error ? <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-destructive">{error}</p> : null}
      <Button type="submit" disabled={pending}>{pending ? <Loader2Icon className="animate-spin" /> : null} Save</Button>
    </form>
  );
}

export function SettingsForms({ paystack, emailOn, contact, bank, delivery }: Props) {
  const [rates, setRates] = useState<Rate[]>(delivery.rates.map((r, key) => ({ ...r, key })));
  const edit = (key: number, change: Partial<Rate>) => setRates((l) => l.map((r) => (r.key === key ? { ...r, ...change } : r)));
  return (
    <div className="space-y-6">
      <ul className="space-y-1 rounded-lg bg-secondary p-5">
        <li>Paystack: <strong>{paystack ? "connected" : "not connected"}</strong></li>
        <li>Email: <strong>{emailOn ? "connected" : "not connected"}</strong>{emailOn ? "" : ". Customers won't get receipts, and nobody can reset a password, until it is."}</li>
      </ul>

      <Section title="Contact details" hint="Shown on the contact page and at the bottom of every page." save={(s) => saveContact({ email: s("email"), phone: s("phone"), whatsapp: s("whatsapp"), address: s("address"), hours: s("hours") })}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Phone" name="phone" type="tel" defaultValue={contact.phone} />
          <Field label="WhatsApp" name="whatsapp" type="tel" defaultValue={contact.whatsapp} />
          <Field label="Email" name="email" type="email" defaultValue={contact.email} />
          <Field label="Opening hours" name="hours" defaultValue={contact.hours} />
        </div>
        <Field label="Address" name="address" defaultValue={contact.address} />
      </Section>

      <Section title="Bank account" hint="Customers see this when they choose bank transfer. Clear all three to turn bank transfer off." save={(s) => saveBank({ bankName: s("bankName"), accountName: s("accountName"), accountNumber: s("accountNumber") })}>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Bank" name="bankName" defaultValue={bank.bankName} />
          <Field label="Account number" name="accountNumber" inputMode="numeric" maxLength={10} defaultValue={bank.accountNumber} />
          <Field label="Account name" name="accountName" defaultValue={bank.accountName} />
        </div>
      </Section>

      <Section
        title="Delivery"
        save={(s, f) => saveDelivery({ otherFee: s("otherFee"), otherEta: s("otherEta"), includedKg: s("includedKg"), extraKg: s("extraKg"), freeOver: s("freeOver"), pickup: f.get("pickup") === "on", pickupNote: s("pickupNote"), rates: rates.map((r) => ({ state: r.state as (typeof states)[number], fee: r.fee, eta: r.eta })) })}
      >
        <div>
          <p className="text-sm font-medium">States with their own price</p>
          <ul className="mt-2 space-y-2">
            {rates.map((r) => (
              <li key={r.key} className="grid grid-cols-[1fr_6rem_auto] gap-2 sm:grid-cols-[1fr_8rem_1fr_auto]">
                <select aria-label="State" required value={r.state} onChange={(e) => edit(r.key, { state: e.target.value })} className={selectClass}><option value="">Choose a state</option>{states.map((x) => <option key={x} value={x} disabled={x !== r.state && rates.some((o) => o.state === x)}>{stateLabel(x)}</option>)}</select>
                <Input aria-label="Price in naira" inputMode="decimal" placeholder="₦" required value={r.fee} onChange={(e) => edit(r.key, { fee: e.target.value })} className="h-10" />
                <Input aria-label="How long it takes" placeholder="1–2 working days" required value={r.eta} onChange={(e) => edit(r.key, { eta: e.target.value })} className="h-10 max-sm:col-span-2 max-sm:row-start-2" />
                <Button type="button" variant="ghost" size="icon-lg" aria-label={`Remove ${r.state || "this state"}`} onClick={() => setRates((l) => l.filter((x) => x.key !== r.key))}><Trash2Icon /></Button>
              </li>
            ))}
          </ul>
          <Button type="button" variant="outline" className="mt-2" onClick={() => setRates((l) => [...l, { key: Math.max(0, ...l.map((r) => r.key)) + 1, state: "", fee: "", eta: "" }])}><PlusIcon /> Add a state</Button>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Every other state (₦)" name="otherFee" inputMode="decimal" required defaultValue={delivery.otherFee} />
          <Field label="How long it takes" name="otherEta" required defaultValue={delivery.otherEta} />
          <Field label="Weight included (kg)" name="includedKg" type="number" min={0} step="any" required defaultValue={delivery.includedKg} />
          <Field label="Each extra kg costs (₦)" name="extraKg" inputMode="decimal" defaultValue={delivery.extraKg} />
          <Field label="Free delivery from (₦)" name="freeOver" inputMode="decimal" defaultValue={delivery.freeOver} hint="Leave empty for never." />
        </div>
        <label className="flex items-center gap-2"><input type="checkbox" name="pickup" defaultChecked={delivery.pickup} className="size-5 accent-primary" /> Customers can collect orders for free</label>
        <Field label="Note about collecting" name="pickupNote" maxLength={200} defaultValue={delivery.pickupNote} />
      </Section>
    </div>
  );
}
