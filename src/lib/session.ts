import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Role } from "@/generated/prisma/enums";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  phone: string | null;
};

/**
 * The signed-in user, or null. Reads the session cookie, then the user row, so the role is always
 * the one in the database (never a stale copy from the cookie). Cached for the length of one request.
 * Components calling this must sit inside <Suspense> (Next.js Cache Components rule).
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Checking a session reads the clock (expiry), so it must never be baked into a prerender.
  await io();
  // Always checked against the database, so a session revoked elsewhere (password reset, sign-out
  // everywhere) stops working at once instead of living on in the 5-minute cookie cache.
  const session = await auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } });
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, image: true, role: true, phone: true },
  });
  return user;
});

/** The signed-in user, or a redirect to log in (coming back here afterwards). */
export async function requireUser(returnTo?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(returnTo ? `/login?next=${encodeURIComponent(returnTo)}` : "/login");
  return user;
}

/** The signed-in user if they have one of `roles`; admins pass every check. */
export async function requireRole(roles: Role[], returnTo?: string): Promise<CurrentUser> {
  const user = await requireUser(returnTo);
  if (user.role !== "ADMIN" && !roles.includes(user.role)) redirect("/account");
  return user;
}

/** For server actions and route handlers: throws instead of redirecting. */
export async function assertRole(roles: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Please log in.");
  if (user.role !== "ADMIN" && !roles.includes(user.role)) throw new Error("You don't have permission to do that.");
  return user;
}

export function homeFor(role: Role) {
  return role === "CUSTOMER" ? "/account" : "/admin";
}
