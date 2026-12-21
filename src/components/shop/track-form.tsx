"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { findOrder } from "@/lib/actions/checkout";

export function TrackForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setError(null);
        start(async () => {
          const res = await findOrder({ number: String(f.get("number")), email: String(f.get("email")) });
          if (res.ok) router.push(res.url);
          else setError(res.error);
        });
      }}
    >
      <div className="space-y-2"><Label htmlFor="number">Order number</Label><Input id="number" name="number" required placeholder="IDGM-XXXXXXX" autoCapitalize="characters" autoComplete="off" className="h-11 uppercase placeholder:normal-case" /></div>
      <div className="space-y-2"><Label htmlFor="email">Email you ordered with</Label><Input id="email" name="email" type="email" required autoComplete="email" className="h-11" /></div>
      {error ? <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? <Loader2Icon className="animate-spin" /> : null} Find my order</Button>
    </form>
  );
}
