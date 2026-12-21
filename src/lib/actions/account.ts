"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

const schema = z.object({ name: z.string().trim().min(2, "Enter your full name.").max(100), phone: z.string().trim().max(20).regex(/^$|^\+?[\d\s()-]{7,20}$/, "Enter a valid phone number.") });

export async function updateProfile(input: z.input<typeof schema>): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Please log in." };
  const v = schema.safeParse(input);
  if (!v.success) return { ok: false, error: v.error.issues[0]?.message ?? "Check the form." };
  await db.user.update({ where: { id: user.id }, data: { name: v.data.name, phone: v.data.phone || null } });
  refresh();
  return { ok: true };
}
