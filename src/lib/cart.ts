"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getQuote } from "@/lib/actions/checkout";
import { MAX_LINES, MAX_PER_ITEM } from "@/lib/price";
import type { Quote } from "@/lib/quote";

/* The cart lives in the browser, so people can shop without an account. It holds only product ids and
 * quantities; names, prices and stock always come from the server (see useQuote). */

export type Line = { id: string; qty: number };
const KEY = "idgm-cart";
const EMPTY: Line[] = [];
const listeners = new Set<() => void>();
let raw: string | null | undefined;
let lines: Line[] = EMPTY;

function read(): Line[] {
  let now: string | null = null;
  try {
    now = localStorage.getItem(KEY);
  } catch {
    return lines; // storage blocked: the cart lasts until the page is closed
  }
  if (now !== raw) {
    raw = now;
    try {
      const v: unknown = JSON.parse(now ?? "[]");
      lines = Array.isArray(v) ? v.filter((l): l is Line => typeof l?.id === "string" && Number.isInteger(l?.qty) && l.qty > 0).slice(0, MAX_LINES) : EMPTY;
    } catch {
      lines = EMPTY;
    }
  }
  return lines;
}

function write(next: Line[]) {
  lines = next;
  try {
    raw = JSON.stringify(next);
    localStorage.setItem(KEY, raw);
  } catch {
    /* storage blocked: keep it in memory */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  window.addEventListener("storage", l); // another tab changed the cart
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", l);
  };
}

export const cart = {
  add(id: string, qty: number, max = MAX_PER_ITEM) {
    const now = read();
    const have = now.find((l) => l.id === id)?.qty ?? 0;
    const total = Math.min(have + qty, max, MAX_PER_ITEM);
    if (!have && now.length >= MAX_LINES) return have;
    write(have ? now.map((l) => (l.id === id ? { id, qty: total } : l)) : [...now, { id, qty: total }]);
    return total;
  },
  set: (id: string, qty: number) => write(qty <= 0 ? read().filter((l) => l.id !== id) : read().map((l) => (l.id === id ? { id, qty: Math.min(qty, MAX_PER_ITEM) } : l))),
  replace: write,
  clear: () => write(EMPTY),
};

export const useCart = () => useSyncExternalStore(subscribe, read, () => EMPTY);

/** False on the server and during the first paint, when the saved cart isn't known yet. */
export const useHydrated = () => useSyncExternalStore(() => () => {}, () => true, () => false);

type Options = { method: "DELIVERY" | "PICKUP"; state?: string; coupon?: string };

/** The server's price for the cart, refreshed whenever anything that affects it changes. */
export function useQuote(lines: Line[], { method, state, coupon }: Options) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [doneKey, setDoneKey] = useState("");
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  const latest = useRef("");
  const settled = useRef("");
  const keyOf = (l: Line[]) => JSON.stringify([l, method, state, coupon, round]);
  const key = keyOf(lines);

  useEffect(() => {
    latest.current = key;
    if (settled.current === key) return;
    const timer = setTimeout(async () => {
      let q: Quote | null = null;
      try {
        const [l, m, s, c] = JSON.parse(key) as [Line[], Options["method"], string | null, string | null];
        q = await getQuote({ lines: l, method: m, state: (s || undefined) as never, coupon: c || undefined });
      } catch {
        /* offline */
      }
      if (latest.current !== key) return; // something newer is on its way
      if (!q) return setFailed(true);
      setFailed(false);
      setQuote(q);
      // Items that sold out or ran low are corrected in the cart too. That needs no second look-up.
      const fixed = q.items.map((i) => ({ id: i.id, qty: i.qty }));
      const parts = JSON.parse(key) as unknown[];
      const fixedKey = JSON.stringify([fixed, ...parts.slice(1)]);
      settled.current = fixedKey;
      setDoneKey(fixedKey);
      if (fixedKey !== key) write(fixed);
    }, 200);
    return () => clearTimeout(timer);
  }, [key]);

  const reload = useCallback(() => setRound((r) => r + 1), []);
  return { quote, updating: doneKey !== key && !failed, failed, reload };
}
