"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const selectClass = "h-10 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 md:text-sm";

/** A label, its input and an optional hint, laid out the same way everywhere. */
export function Field({ label, name, hint, children, ...input }: { label: string; name: string; hint?: string; children?: React.ReactNode } & React.ComponentProps<typeof Input>) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      {children ?? <Input id={name} name={name} className="h-10" aria-describedby={hint ? `${name}-hint` : undefined} {...input} />}
      {hint ? <p id={`${name}-hint`} className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
