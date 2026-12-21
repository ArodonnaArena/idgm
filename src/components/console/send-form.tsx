"use client";

import { useTransition } from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function SendForm({ action, pickup }: { action: (note?: string) => Promise<{ ok: true; message?: string } | { ok: false; error: string }>; pickup: boolean }) {
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const note = String(new FormData(e.currentTarget).get("note") ?? "");
        start(async () => {
          const r = await action(note);
          if (r.ok) toast.success(r.message);
          else toast.error(r.error);
        });
      }}
    >
      <Label htmlFor="note">Message for the customer (optional)</Label>
      <Textarea id="note" name="note" rows={2} maxLength={500} placeholder={pickup ? "Where and when to collect" : "Courier, tracking number or driver's phone number"} />
      <Button type="submit" disabled={pending}>{pending ? <Loader2Icon className="animate-spin" /> : null} {pickup ? "Tell them it's ready" : "Mark as sent"}</Button>
    </form>
  );
}
