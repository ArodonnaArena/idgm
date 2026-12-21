"use client";

import Link from "next/link";
import { ShoppingCartIcon } from "lucide-react";
import { useCart } from "@/lib/cart";

export function CartLink() {
  const count = useCart().reduce((n, l) => n + l.qty, 0);
  return (
    <Link href="/cart" className="relative inline-flex size-11 items-center justify-center rounded-full text-brand hover:bg-secondary" aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}>
      <ShoppingCartIcon className="size-6" />
      <span className="absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-berry px-1 text-[11px] font-bold text-white tabular-nums ring-2 ring-white">{count}</span>
    </Link>
  );
}
