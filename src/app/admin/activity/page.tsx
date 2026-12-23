import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/console/console-shell";
import { pageOf, Pager } from "@/components/console/filters";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Activity log" };
const SIZE = 60;

const words: Record<string, string> = {
  "payment.paystack.success": "Paystack payment received", "payment.transfer.approved": "approved a bank transfer", "payment.transfer.rejected": "rejected a bank transfer", "payment.refunded": "recorded a refund",
  "order.sent": "sent out an order", "order.delivered": "finished an order", "order.cancelled": "cancelled an order", "order.resolved": "marked an order as sorted out",
  "product.created": "added a product", "product.updated": "changed a product", "product.deleted": "deleted a product", "category.saved": "saved a category", "category.deleted": "deleted a category",
  "coupon.created": "created a discount code", "coupon.on": "turned on a discount code", "coupon.off": "turned off a discount code",
  "property.created": "added a property", "property.updated": "changed a property", "property.deleted": "deleted a property", "user.role": "changed a role", "settings.updated": "changed settings",
};

/** Role names as people read them: STAFF is called a shop manager on the site. */
const roleWord = (r: string) => (r === "STAFF" ? "shop manager" : r.toLowerCase());

function describe(d: unknown) {
  if (!d || typeof d !== "object") return "";
  const v = d as Record<string, unknown>;
  const s = (k: string) => (typeof v[k] === "string" ? (v[k] as string) : "");
  return [s("name"), s("order"), s("reference"), s("to") && `${roleWord(s("from")) || "none"} to ${roleWord(s("to"))}`, s("reason") && `“${s("reason")}”`].filter(Boolean).join(", ");
}

export default async function AdminActivity({ searchParams }: PageProps<"/admin/activity">) {
  await requireRole([], "/admin/activity");
  const page = pageOf((await searchParams).page);
  const [rows, total] = await Promise.all([db.auditLog.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { actor: { select: { name: true } } } }), db.auditLog.count()]);
  return (
    <div className="max-w-4xl">
      <PageHeader title="Activity log" description="Payments, orders and changes made in this admin area." />
      {rows.length ? (
        <>
          <ol className="divide-y rounded-lg border">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap justify-between gap-x-6 px-4 py-3">
                <p className="min-w-0 break-words">{r.actor ? <strong>{r.actor.name} </strong> : null}{words[r.action] ?? r.action}{describe(r.details) ? <span className="text-muted-foreground">: {describe(r.details)}</span> : null}</p>
                <time className="text-sm text-muted-foreground">{formatDateTime(r.createdAt)}</time>
              </li>
            ))}
          </ol>
          <Pager path="/admin/activity" params={{}} page={page} total={total} size={SIZE} />
        </>
      ) : <EmptyState title="Nothing has happened yet" />}
    </div>
  );
}
