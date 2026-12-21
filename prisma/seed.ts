/** Demo content and test accounts for local development. Refuses to touch any other database. */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient } from "../src/generated/prisma/client";
import { pgConfig } from "../src/lib/db-config";
import { addStarter } from "./starter";

async function main() {
  const url = process.env.DATABASE_URL ?? "";
  if (!url || !["localhost", "127.0.0.1"].includes(new URL(url).hostname)) throw new Error("This adds fake data, so it only runs on a local database.");
  const db = new PrismaClient({ adapter: new PrismaPg(pgConfig(url)) });
  await addStarter(db);
  const password = await hashPassword("password123");
  for (const [email, name, role] of [["admin@idgm.test", "Ada Admin", "ADMIN"], ["staff@idgm.test", "Seun Staff", "STAFF"], ["customer@idgm.test", "Chidi Customer", "CUSTOMER"]] as const) {
    if (await db.user.findUnique({ where: { email } })) continue;
    const id = randomUUID();
    await db.user.create({ data: { id, email, name, role, accounts: { create: { id: randomUUID(), accountId: id, providerId: "credential", password } } } });
  }
  const cat = Object.fromEntries((await db.category.findMany()).map((c) => [c.slug, c.id]));
  await db.product.update({ where: { sku: "AGR-RICE-025" }, data: { status: "ACTIVE", stock: 40, featured: true } });
  const demo = [
    { sku: "DEMO-RICE-10", name: "Demo Long Grain Rice", unit: "10 kg bag", priceKobo: 820_000, salePriceKobo: 760_000, stock: 12, weightGrams: 10_000, categoryId: cat.agriculture, image: "/images/farm.webp" },
    { sku: "DEMO-CUT-24", name: "Demo Cutlery Set", unit: "Set of 24", priceKobo: 1_500_000, salePriceKobo: null, stock: 3, weightGrams: 1_400, categoryId: cat.kitchenware, image: "/images/kitchen.webp" },
    { sku: "DEMO-SPOON", name: "Demo Serving Spoon", unit: null, priceKobo: 250_000, salePriceKobo: null, stock: 0, weightGrams: 200, categoryId: cat.kitchenware, image: null },
  ];
  for (const { image, ...d } of demo)
    await db.product.upsert({ where: { sku: d.sku }, update: { stock: d.stock }, create: { ...d, slug: d.sku.toLowerCase(), status: "ACTIVE", description: "Demo product for testing.", images: image ? { create: [{ url: image, position: 0 }] } : undefined } });
  await db.coupon.upsert({ where: { code: "DEMO10" }, update: {}, create: { code: "DEMO10", kind: "PERCENT", value: 10, minSubtotalKobo: 500_000 } });
  await db.setting.upsert({ where: { key: "bankTransfer" }, update: {}, create: { key: "bankTransfer", value: { bankName: "Demo Bank", accountName: "IDGM Universal Limited", accountNumber: "0123456789" } } });
  for (const p of [
    { slug: "demo-duplex", title: "Demo four-bedroom duplex", listing: "SALE", type: "HOUSE", priceNaira: 120_000_000, area: "Gowon Estate", city: "Lagos", state: "Lagos", bedrooms: 4, bathrooms: 5, sizeSqm: 420, features: ["Borehole", "Fenced compound", "Parking for four cars"], image: "/images/home.webp" },
    { slug: "demo-flat", title: "Demo two-bedroom flat", listing: "RENT", type: "APARTMENT", priceNaira: 2_500_000, rentPeriod: "year", area: "Wuse 2", city: "Abuja", state: "FCT", bedrooms: 2, bathrooms: 2, sizeSqm: null, features: [], image: null },
  ] as const) {
    const { image, features, ...d } = p;
    await db.property.upsert({ where: { slug: p.slug }, update: {}, create: { ...d, features: [...features], status: "AVAILABLE", description: "Demo listing for testing.", images: image ? { create: [{ url: image, position: 0 }] } : undefined } });
  }
  await db.$disconnect();
  console.log("✓ Demo data ready. Log in as admin@idgm.test, staff@idgm.test or customer@idgm.test, password: password123");
}

main().catch((e) => {
  console.error(`✗ ${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
