"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cart, useCart } from "@/lib/cart";

/** On phones the buy button scrolls away with the photos; this keeps one at the bottom of the screen. */
export function StickyBuy({ id, name, stock, price }: { id: string; name: string; stock: number; price: string }) {
  const router = useRouter();
  const inCart = useCart().find((l) => l.id === id)?.qty ?? 0;
  return (
    <div data-sticky-buy className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-(--shadow-float) backdrop-blur lg:hidden print:hidden">
      <div className="mx-auto flex max-w-xl items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-muted-foreground">{name}</p>
          <p className="text-lg font-bold text-ink tabular-nums">{price}</p>
        </div>
        {inCart ? (
          <Button size="lg" variant="outline" className="h-12 rounded-full px-5" onClick={() => router.push("/cart")}>View cart ({inCart})</Button>
        ) : (
          <Button
            size="lg"
            className="h-12 rounded-full px-6 font-heading text-lg font-bold"
            onClick={() => {
              cart.add(id, 1, stock);
              toast.success("Added to your cart", { action: { label: "View cart", onClick: () => router.push("/cart") } });
            }}
          >
            Add to cart
          </Button>
        )}
      </div>
    </div>
  );
}
