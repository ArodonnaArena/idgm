"use client";

import { useId, useRef, useState, useTransition } from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { Field, selectClass } from "@/components/console/fields";
import { Button } from "@/components/ui/button";
import { createCoupon, saveCategory } from "@/lib/actions/admin-catalog";

export function CategoryForm({ id, initial }: { id: string | null; initial: { name: string; description: string; position: number } }) {
  const [pending, start] = useTransition();
  const uid = useId();
  return (
    <form
      className="grid items-end gap-3 sm:grid-cols-[1fr_1.6fr_5rem_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const s = (k: string) => String(f.get(uid + k) ?? "");
        start(async () => {
          const r = await saveCategory(id, { name: s("name"), description: s("description"), position: s("position") });
          if (r.ok) toast.success(r.message);
          else toast.error(r.error);
        });
      }}
    >
      <Field label="Name" name={`${uid}name`} required minLength={2} defaultValue={initial.name} />
      <Field label="Short description" name={`${uid}description`} maxLength={200} defaultValue={initial.description} />
      <Field label="Order" name={`${uid}position`} type="number" min={0} required defaultValue={initial.position} />
      <Button type="submit" variant={id ? "outline" : "default"} className="h-10" disabled={pending}>{pending ? <Loader2Icon className="animate-spin" /> : null} {id ? "Save" : "Add"}</Button>
    </form>
  );
}

export function CouponForm() {
  const [pending, start] = useTransition();
  const [kind, setKind] = useState<"PERCENT" | "FIXED" | "FREE_DELIVERY">("PERCENT");
  const [error, setError] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      className="space-y-5 rounded-lg border p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const s = (k: string) => String(f.get(k) ?? "");
        setError(null);
        start(async () => {
          const r = await createCoupon({ code: s("code"), kind, value: s("value"), minSpend: s("minSpend"), maxUses: s("maxUses"), endsAt: s("endsAt") });
          if (!r.ok) return setError(r.error);
          toast.success(r.message);
          form.current?.reset();
        });
      }}
    >
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Code" name="code" required minLength={3} maxLength={30} placeholder="WELCOME10" className="h-10 uppercase placeholder:normal-case" />
        <Field label="Gives" name="kind"><select id="kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={selectClass}><option value="PERCENT">Percent off</option><option value="FIXED">Naira off</option><option value="FREE_DELIVERY">Free delivery</option></select></Field>
        {kind === "FREE_DELIVERY" ? null : <Field label={kind === "PERCENT" ? "Percent" : "Amount (₦)"} name="value" inputMode="decimal" required />}
        <Field label="Smallest spend (₦)" name="minSpend" inputMode="decimal" hint="Optional" />
        <Field label="Times it can be used" name="maxUses" type="number" min={1} hint="Optional, counted across all customers" />
        <Field label="Last day" name="endsAt" type="date" hint="Optional" />
      </div>
      {error ? <p role="alert" className="text-destructive">{error}</p> : null}
      <Button type="submit" disabled={pending}>{pending ? <Loader2Icon className="animate-spin" /> : null} Create code</Button>
    </form>
  );
}
