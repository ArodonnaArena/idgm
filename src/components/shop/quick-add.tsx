"use client";

import { useRouter } from "next/navigation";
import { CheckIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { cart, useCart } from "@/lib/cart";
import { cn } from "@/lib/utils";

/** Adds one to the cart straight from a product card, so a regular order doesn't need a trip to every product page. */
export function QuickAdd({ id, name, stock }: { id: string; name: string; stock: number }) {
  const router = useRouter();
  const inCart = useCart().find((l) => l.id === id)?.qty ?? 0;
  const full = inCart >= stock;
  return (
    <button
      type="button"
      aria-label={inCart ? `Add another ${name} to your cart (${inCart} in cart)` : `Add ${name} to your cart`}
      onClick={() => {
        if (full) return void toast.info(`You already have all ${stock} we have left.`);
        cart.add(id, 1, stock);
        toast.success(`${name} added to your cart`, { action: { label: "View cart", onClick: () => router.push("/cart") } });
      }}
      className={cn(
        "absolute right-2.5 bottom-2.5 z-10 inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold shadow-(--shadow-float) outline-none transition-[background-color,transform] active:scale-95 focus-visible:ring-3 focus-visible:ring-ring/60",
        inCart ? "bg-ink text-white hover:bg-ink/90" : "bg-white text-ink hover:bg-gold",
      )}
    >
      {inCart ? <><CheckIcon className="size-4" aria-hidden /><span className="tabular-nums">{inCart}</span></> : <><PlusIcon className="size-5" aria-hidden /><span className="max-sm:sr-only">Add</span></>}
    </button>
  );
}
