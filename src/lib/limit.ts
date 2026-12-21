import "server-only";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";

/**
 * Limits how often one visitor can use a public form. Counted in the database, because each server instance on
 * Vercel has its own memory. Returns false when the visitor should wait. Addresses are stored only as a hash.
 */
export async function allow(form: string, max: number, windowMinutes: number) {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const key = `form:${form}:${createHash("sha256").update(`${ip}${process.env.BETTER_AUTH_SECRET ?? ""}`).digest("base64url").slice(0, 24)}`;
  const now = Date.now();
  const since = BigInt(now - windowMinutes * 60_000);
  // One statement, so two requests at once can't both slip under the limit.
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "rateLimit" ("id", "key", "count", "lastRequest") VALUES (${key}, ${key}, 1, ${BigInt(now)})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "rateLimit"."lastRequest" < ${since} THEN 1 ELSE "rateLimit"."count" + 1 END,
      "lastRequest" = CASE WHEN "rateLimit"."lastRequest" < ${since} THEN ${BigInt(now)} ELSE "rateLimit"."lastRequest" END
    RETURNING "count"`;
  return (rows[0]?.count ?? 1) <= max;
}
export const TOO_MANY = "That's a lot of tries in a short time. Please wait a few minutes and try again.";
