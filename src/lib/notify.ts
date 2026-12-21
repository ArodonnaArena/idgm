import "server-only";
import { db } from "@/lib/db";
import { emails, sendLater } from "@/lib/email";

/* Notification emails. Each looks up what it needs and is sent after the response (see sendLater). */

const team = async (who: "ADMIN" | "STAFF") =>
  (await db.user.findMany({ where: { role: { in: who === "ADMIN" ? ["ADMIN"] : ["ADMIN", "STAFF"] } }, select: { email: true } })).map((p) => p.email);

/** Tells the team something is waiting. "ADMIN" for money matters; "STAFF" also includes admins. */
export function notifyTeam(who: "ADMIN" | "STAFF", subject: string, line: string, path: string) {
  sendLater(
    (async () => {
      const to = await team(who);
      return to.length ? emails.teamAlert(to, subject, line, path) : null;
    })(),
  );
}

/** The customer's receipt, and a note to the team that there is something to pack. */
export function notifyOrderPaid(orderId: string) {
  const load = db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  sendLater(load.then((o) => (o ? emails.orderPaid(o) : null)));
  sendLater(
    (async () => {
      const [o, to] = await Promise.all([db.order.findUnique({ where: { id: orderId }, select: { number: true, name: true, attention: true } }), team("STAFF")]);
      if (!o || !to.length) return null;
      return emails.teamAlert(to, `New paid order ${o.number}`, `${o.name} has paid for order ${o.number}.${o.attention ? ` Needs attention: ${o.attention}` : ""}`, `/admin/orders/${orderId}`);
    })(),
  );
}
