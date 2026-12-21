"use client";

import { useState, useTransition } from "react";
import { CheckCircle2Icon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { sendEnquiry } from "@/lib/actions/enquiry";

type Props = { kind?: "GENERAL" | "WHOLESALE"; property?: { id: string; title: string }; initial?: { name: string; email: string; phone: string } };

export function EnquiryForm({ kind = "GENERAL", property, initial }: Props) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  if (sent)
    return (
      <div role="status" className="rounded-lg bg-secondary p-6">
        <CheckCircle2Icon className="size-8 text-success" />
        <p className="mt-3 text-lg font-semibold">Message sent</p>
        <p className="mt-1 text-muted-foreground">We&apos;ll reply by email or phone.</p>
      </div>
    );
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const s = (k: string) => String(f.get(k) ?? "");
        setError(null);
        start(async () => {
          const res = await sendEnquiry({ kind: property ? "PROPERTY" : (s("kind") as "GENERAL" | "WHOLESALE"), name: s("name"), email: s("email"), phone: s("phone"), message: s("message"), propertyId: property?.id, website: s("website") });
          if (res.ok) setSent(true);
          else setError(res.error);
        });
      }}
    >
      {property ? null : (
        <fieldset>
          <legend className="text-sm font-medium">What is it about?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {([["GENERAL", "A question"], ["WHOLESALE", "A wholesale order"]] as const).map(([v, label]) => (
              <label key={v} className="cursor-pointer rounded-lg border border-input px-4 py-2.5 text-sm font-medium has-checked:border-primary has-checked:bg-secondary has-focus-visible:ring-3 has-focus-visible:ring-ring/40">
                <input type="radio" name="kind" value={v} defaultChecked={v === kind} className="sr-only" /> {label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="space-y-2"><Label htmlFor="eq-name">Full name</Label><Input id="eq-name" name="name" autoComplete="name" required minLength={2} defaultValue={initial?.name} className="h-11" /></div>
      <div className="space-y-2"><Label htmlFor="eq-email">Email</Label><Input id="eq-email" name="email" type="email" autoComplete="email" required defaultValue={initial?.email} className="h-11" /></div>
      <div className="space-y-2"><Label htmlFor="eq-phone">Phone (optional)</Label><Input id="eq-phone" name="phone" type="tel" autoComplete="tel" defaultValue={initial?.phone} className="h-11" /></div>
      <div className="space-y-2">
        <Label htmlFor="eq-message">Message</Label>
        <Textarea id="eq-message" name="message" rows={5} required minLength={10} maxLength={3000} defaultValue={property ? `I'd like to view “${property.title}”. Is it still available?` : undefined} placeholder={property ? undefined : "For wholesale, tell us the product, quantity and delivery state."} />
      </div>
      <div className="hidden" aria-hidden><label>Website <input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {error ? <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? <Loader2Icon className="animate-spin" /> : null} Send message</Button>
    </form>
  );
}
