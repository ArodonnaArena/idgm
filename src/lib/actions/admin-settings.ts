"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { states } from "@/lib/company";
import { db } from "@/lib/db";
import { parseNaira } from "@/lib/format";
import { getCurrentUser } from "@/lib/session";
import type { BankDetails, Contact, DeliverySettings } from "@/lib/settings";

type Result = { ok: true; message?: string } | { ok: false; error: string };

async function admin() {
  const u = await getCurrentUser();
  return u?.role === "ADMIN" ? u : null;
}
const NO: Result = { ok: false, error: "Only an admin can change this." };
const bad = (e: z.ZodError): Result => ({ ok: false, error: e.issues[0]?.message ?? "Check the form." });

async function save(actorId: string, key: "contact" | "delivery" | "bankTransfer", value: Contact | DeliverySettings | BankDetails): Promise<Result> {
  await db.$transaction([
    db.setting.upsert({ where: { key }, create: { key, value }, update: { value } }),
    db.auditLog.create({ data: { actorId, action: "settings.updated", targetType: "setting", targetId: key, details: { name: { contact: "contact details", delivery: "delivery", bankTransfer: "bank account" }[key] } } }),
  ]);
  updateTag("settings");
  refresh();
  return { ok: true, message: "Saved." };
}

const phone = z.string().trim().max(30).regex(/^$|^\+?[\d\s()-]{7,30}$/, "Enter a valid phone number, or leave it empty.");
const contactSchema = z.object({
  email: z.union([z.literal(""), z.email("Enter a valid email address.").max(160)]),
  phone,
  whatsapp: phone,
  address: z.string().trim().max(300),
  hours: z.string().trim().max(200),
});
export async function saveContact(input: z.input<typeof contactSchema>): Promise<Result> {
  const me = await admin();
  if (!me) return NO;
  const v = contactSchema.safeParse(input);
  return v.success ? save(me.id, "contact", v.data) : bad(v.error);
}

const bankSchema = z.object({
  bankName: z.string().trim().max(80),
  accountName: z.string().trim().max(120),
  accountNumber: z.string().trim().regex(/^$|^\d{10}$/, "A Nigerian account number has 10 digits."),
});
export async function saveBank(input: z.input<typeof bankSchema>): Promise<Result> {
  const me = await admin();
  if (!me) return NO;
  const v = bankSchema.safeParse(input);
  if (!v.success) return bad(v.error);
  const filled = Object.values(v.data).filter(Boolean).length;
  if (filled !== 0 && filled !== 3) return { ok: false, error: "Fill in all three, or clear all three to turn bank transfer off." };
  return save(me.id, "bankTransfer", v.data);
}

const deliverySchema = z.object({
  otherFee: z.string(),
  otherEta: z.string().trim().min(2, "Say how long delivery takes.").max(60),
  includedKg: z.coerce.number({ message: "Enter the weight in kg." }).min(0).max(1000),
  extraKg: z.string(),
  freeOver: z.string(),
  pickup: z.boolean(),
  pickupNote: z.string().trim().max(200),
  rates: z.array(z.object({ state: z.enum(states, { message: "Choose a state for each price." }), fee: z.string(), eta: z.string().trim().min(2, "Say how long delivery takes for each state.").max(60) })).max(states.length),
});
export async function saveDelivery(input: z.input<typeof deliverySchema>): Promise<Result> {
  const me = await admin();
  if (!me) return NO;
  const parsed = deliverySchema.safeParse(input);
  if (!parsed.success) return bad(parsed.error);
  const v = parsed.data;
  const otherFeeKobo = parseNaira(v.otherFee);
  const extraKgKobo = parseNaira(v.extraKg || "0");
  const freeOverKobo = parseNaira(v.freeOver || "0");
  const rates = v.rates.map((r) => ({ state: r.state, feeKobo: parseNaira(r.fee) ?? -1, eta: r.eta }));
  const tooBig = 100_000_000; // ₦1 million, far above any real delivery price
  if (otherFeeKobo === null || extraKgKobo === null || freeOverKobo === null || freeOverKobo > 1_000_000_000 || otherFeeKobo > tooBig || extraKgKobo > tooBig || rates.some((r) => r.feeKobo < 0 || r.feeKobo > tooBig))
    return { ok: false, error: "Enter each price as a number, like 2,500." };
  if (new Set(rates.map((r) => r.state)).size !== rates.length) return { ok: false, error: "A state is in the list twice." };
  await db.$transaction([db.deliveryRate.deleteMany(), db.deliveryRate.createMany({ data: rates })]);
  return save(me.id, "delivery", { otherFeeKobo, otherEta: v.otherEta, includedKg: v.includedKg, extraKgKobo, freeOverKobo, pickup: v.pickup, pickupNote: v.pickupNote });
}

export async function setUserRole(userId: string, role: "CUSTOMER" | "STAFF" | "ADMIN"): Promise<Result> {
  const me = await admin();
  if (!me) return NO;
  if (!["CUSTOMER", "STAFF", "ADMIN"].includes(role)) return { ok: false, error: "Unknown role." };
  // Nobody can change their own role, so there is always at least one admin left.
  if (userId === me.id) return { ok: false, error: "Another admin has to change your role." };
  const before = await db.user.findUnique({ where: { id: userId }, select: { role: true, name: true } });
  if (!before) return { ok: false, error: "That person no longer has an account." };
  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { role } }),
    db.auditLog.create({ data: { actorId: me.id, action: "user.role", targetType: "user", targetId: userId, details: { name: before.name, from: before.role, to: role } } }),
  ]);
  refresh();
  return { ok: true, message: "Role changed." };
}
