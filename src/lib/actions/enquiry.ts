"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { allow, TOO_MANY } from "@/lib/limit";
import { notifyTeam } from "@/lib/notify";

const schema = z.object({
  kind: z.enum(["GENERAL", "WHOLESALE", "PROPERTY"]),
  name: z.string().trim().min(2, "Enter your name.").max(100),
  email: z.email("Enter a valid email address.").max(160).transform((e) => e.toLowerCase()),
  phone: z.string().trim().max(30).optional(),
  message: z.string().trim().min(10, "Tell us a little more (at least 10 characters).").max(3000),
  propertyId: z.string().max(64).optional(),
  /** Hidden from people. Only automated spam fills it in. */
  website: z.string().max(200).optional(),
});

export async function sendEnquiry(input: z.input<typeof schema>): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const { website, propertyId, ...v } = parsed.data;
  if (website) return { ok: true };
  if (!(await allow("enquiry", 6, 30))) return { ok: false, error: TOO_MANY };
  const property = propertyId ? await db.property.findFirst({ where: { id: propertyId, status: { in: ["AVAILABLE", "UNDER_OFFER"] } }, select: { id: true, title: true } }) : null;
  if (v.kind === "PROPERTY" && !property) return { ok: false, error: "That property is no longer listed. Please use the contact page." };
  await db.enquiry.create({ data: { ...v, phone: v.phone || null, propertyId: property?.id ?? null } });
  notifyTeam("STAFF", property ? `New enquiry: ${property.title}` : v.kind === "WHOLESALE" ? "New wholesale enquiry" : "New message from the website", `${v.name} sent a message. Their contact details are in the admin area.`, "/admin/messages");
  return { ok: true };
}
