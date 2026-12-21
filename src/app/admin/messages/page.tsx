import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/console/action-button";
import { Tone } from "@/components/console/badges";
import { EmptyState, PageHeader } from "@/components/console/console-shell";
import { Filters, pageOf, Pager, textOf } from "@/components/console/filters";
import { setHandled } from "@/lib/actions/admin-catalog";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { requireRole } from "@/lib/session";
import type { Prisma } from "@/generated/prisma/client";

export const metadata: Metadata = { title: "Messages" };
const SIZE = 30;
const kinds = { GENERAL: "Question", WHOLESALE: "Wholesale", PROPERTY: "Property" } as const;

export default async function AdminMessages({ searchParams }: PageProps<"/admin/messages">) {
  await requireRole(["STAFF"], "/admin/messages");
  const sp = await searchParams;
  const q = textOf(sp.q);
  const page = pageOf(sp.page);
  const show = sp.show === "done" ? "done" : "";
  const like = { contains: q, mode: "insensitive" } as const;
  const where: Prisma.EnquiryWhereInput = { handledAt: show ? { not: null } : null, ...(q ? { OR: [{ name: like }, { email: like }, { message: like }] } : {}) };
  const [rows, total] = await Promise.all([db.enquiry.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { property: { select: { id: true, title: true } } } }), db.enquiry.count({ where })]);
  return (
    <>
      <PageHeader title="Messages" />
      <Filters path="/admin/messages" q={q} param="show" value={show} placeholder="Search messages" options={[["", "Waiting"], ["done", "Answered"]]} />
      {rows.length ? (
        <>
          <ul className="space-y-4">
            {rows.map((m) => (
              <li key={m.id} className="rounded-lg border p-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><p className="text-lg font-semibold">{m.name}</p><Tone tone={m.kind === "GENERAL" ? "grey" : "gold"}>{kinds[m.kind]}</Tone><span className="ml-auto text-sm text-muted-foreground">{formatDateTime(m.createdAt)}</span></div>
                {m.property ? <p className="text-sm">About <Link href={`/admin/properties/${m.property.id}`} className="text-primary hover:underline">{m.property.title}</Link></p> : null}
                <p className="mt-3 max-w-2xl break-words whitespace-pre-line">{m.message}</p>
                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <a href={`mailto:${m.email}`} className="font-medium text-primary hover:underline">{m.email}</a>
                  {m.phone ? <a href={`tel:${m.phone.replace(/[^\d+]/g, "")}`} className="font-medium text-primary hover:underline">{m.phone}</a> : null}
                  <ActionButton className="ml-auto" action={setHandled.bind(null, m.id, !m.handledAt)}>{m.handledAt ? "Move back to waiting" : "Mark as answered"}</ActionButton>
                </div>
              </li>
            ))}
          </ul>
          <Pager path="/admin/messages" params={{ ...(q && { q }), ...(show && { show }) }} page={page} total={total} size={SIZE} />
        </>
      ) : <EmptyState title={q ? "No messages match that" : show ? "Nothing here yet" : "No messages waiting"} />}
    </>
  );
}
