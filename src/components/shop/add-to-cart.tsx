"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Quantity } from "@/components/shop/quantity";
import { cart, useCart } from "@/lib/cart";

export function AddToCart({ id, name, stock }: { id: string; name: string; stock: number }) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const inCart = useCart().find((l) => l.id === id)?.qty ?? 0;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Quantity value={qty} max={stock} onChange={setQty} label={`Quantity of ${name}`} />
        <Button
          size="lg"
          className="h-12 min-w-48 flex-1 rounded-full font-heading text-xl font-bold sm:flex-none"
          onClick={() => {
            if (inCart >= stock) return void toast.info(`You already have all ${stock} we have left.`);
            const now = cart.add(id, qty, stock);
            toast.success(now < inCart + qty ? `Only ${stock} left, so your cart now has all of them.` : "Added to your cart", { action: { label: "View cart", onClick: () => router.push("/cart") } });
            setQty(1);
          }}
        >
          Add to cart
        </Button>
      </div>
      {inCart ? <p className="mt-3 text-sm text-muted-foreground">{inCart} in your cart</p> : null}
    </div>
  );
}
