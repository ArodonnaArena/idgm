"use client";

import { MinusIcon, PlusIcon } from "lucide-react";

/** Plus and minus buttons around a number you can also type into. */
export function Quantity({ value, max, onChange, label }: { value: number; max: number; onChange: (n: number) => void; label: string }) {
  const set = (n: number) => onChange(Math.max(1, Math.min(max, n)));
  const btn = "grid h-11 w-11 place-items-center rounded-md hover:bg-muted disabled:opacity-35";
  return (
    <div className="inline-flex items-center rounded-lg border border-input" role="group" aria-label={label}>
      <button type="button" className={btn} onClick={() => set(value - 1)} disabled={value <= 1} aria-label="One fewer"><MinusIcon className="size-4" /></button>
      <input
        key={value}
        defaultValue={value}
        inputMode="numeric"
        aria-label="Quantity"
        className="h-11 w-11 bg-transparent text-center font-semibold tabular-nums outline-none focus-visible:bg-muted"
        onBlur={(e) => {
          const n = parseInt(e.target.value, 10);
          if (Number.isFinite(n)) set(n);
          e.target.value = String(Number.isFinite(n) ? Math.max(1, Math.min(max, n)) : value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
      />
      <button type="button" className={btn} onClick={() => set(value + 1)} disabled={value >= max} aria-label="One more"><PlusIcon className="size-4" /></button>
    </div>
  );
}
