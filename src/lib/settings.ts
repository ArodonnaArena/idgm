import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";

export type Contact = { email: string; phone: string; whatsapp: string; address: string; hours: string };
export type DeliverySettings = {
  /** Everywhere without its own price. */
  otherFeeKobo: number;
  otherEta: string;
  /** Weight covered by the basic fee; every extra kg adds extraKgKobo. */
  includedKg: number;
  extraKgKobo: number;
  /** Orders of at least this much are delivered free. 0 = never. */
  freeOverKobo: number;
  pickup: boolean;
  pickupNote: string;
};

export const defaultContact: Contact = { email: "", phone: "", whatsapp: "", address: "", hours: "" };
export const defaultDelivery: DeliverySettings = {
  otherFeeKobo: 250_000,
  otherEta: "3–5 working days",
  includedKg: 5,
  extraKgKobo: 5_000,
  freeOverKobo: 0,
  pickup: true,
  pickupNote: "We'll tell you when your order is ready to collect.",
};

/** Settings that public pages show. Cached; saving settings in the admin area refreshes it. */
export async function getContact(): Promise<Contact> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  const row = await db.setting.findUnique({ where: { key: "contact" } });
  return { ...defaultContact, ...((row?.value as Partial<Contact> | undefined) ?? {}) };
}

/** Read fresh, because it decides what customers are charged. */
export async function getDelivery() {
  const [row, rates] = await Promise.all([db.setting.findUnique({ where: { key: "delivery" } }), db.deliveryRate.findMany({ orderBy: { state: "asc" } })]);
  return { settings: { ...defaultDelivery, ...((row?.value as Partial<DeliverySettings> | undefined) ?? {}) } as DeliverySettings, rates };
}

export type BankDetails = { bankName: string; accountName: string; accountNumber: string };
export async function getBankDetails(): Promise<BankDetails | null> {
  const s = await db.setting.findUnique({ where: { key: "bankTransfer" } });
  const v = (s?.value ?? null) as Partial<BankDetails> | null;
  if (!v?.bankName || !v.accountName || !v.accountNumber) return null;
  return { bankName: v.bankName, accountName: v.accountName, accountNumber: v.accountNumber };
}
