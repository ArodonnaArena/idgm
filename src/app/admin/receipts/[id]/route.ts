import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { signedDownloadUrl } from "@/lib/storage";

/** Opens a bank-transfer receipt: admins only, through a link that expires after a few minutes. */
export async function GET(req: Request, { params }: RouteContext<"/admin/receipts/[id]">) {
  const user = await getCurrentUser();
  if (user?.role !== "ADMIN") return new Response("Not found", { status: 404 });
  const { id } = await params;
  const p = await db.payment.findUnique({ where: { id }, select: { proofKey: true } });
  const url = p?.proofKey ? await signedDownloadUrl(p.proofKey) : null;
  if (!url) return new Response("No receipt", { status: 404 });
  return Response.redirect(new URL(url, req.url), 302);
}
