import "server-only";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/**
 * Loads an order for the person it belongs to: whoever holds its secret link, or the signed-in customer who
 * placed it. Everyone else gets null, the same as for an order that doesn't exist.
 */
export async function getCustomerOrder(number: string, key?: string | null) {
  if (typeof number !== "string" || !/^[A-Z0-9-]{6,24}$/.test(number)) return null;
  const order = await db.order.findUnique({
    where: { number },
    include: {
      items: { orderBy: { name: "asc" } },
      payments: { orderBy: { createdAt: "desc" } },
      events: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!order) return null;
  if (typeof key === "string" && same(key, order.key)) return order;
  const user = await getCurrentUser();
  return user && order.userId === user.id ? order : null;
}
export type CustomerOrder = NonNullable<Awaited<ReturnType<typeof getCustomerOrder>>>;

export const orderPath = (o: { number: string; key: string }) => `/order/${o.number}?key=${o.key}`;
