import type { Metadata } from "next";
import { ConsoleNav } from "@/components/console/console-nav";
import { ConsoleShell } from "@/components/console/console-shell";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: { template: "%s · Admin · IDGM Universal", default: "Admin" }, robots: { index: false } };

/** Sidebar with live counts of what is waiting. Counts are only looked up for staff. */
async function Nav() {
  const user = await getCurrentUser();
  if (!user || user.role === "CUSTOMER") return null;
  const [orders, messages] = await Promise.all([
    db.order.count({ where: { OR: [{ status: "PAID" }, { attention: { not: null } }, { payments: { some: { provider: "BANK_TRANSFER", state: "PENDING" } } }] } }),
    db.enquiry.count({ where: { handledAt: null } }),
  ]);
  return <ConsoleNav isAdmin={user.role === "ADMIN"} badges={{ "/admin/orders": orders, "/admin/messages": messages }} />;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <ConsoleShell nav={<Nav />}>{children}</ConsoleShell>;
}
