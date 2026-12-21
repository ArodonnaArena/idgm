import type { PrismaClient } from "../src/generated/prisma/client";

/** Real starting content, carried over from the old IDGM site. Only adds what is missing, so it never undoes an edit. */
export async function addStarter(db: PrismaClient) {
  await db.category.createMany({
    skipDuplicates: true,
    data: [
      { slug: "agriculture", name: "Farm produce", description: "Rice and other staples, by the bag or in bulk.", position: 1 },
      { slug: "kitchenware", name: "Kitchenware", description: "Cutlery and utensils for homes and caterers.", position: 2 },
    ],
  });
  await db.setting.createMany({
    skipDuplicates: true,
    data: [{ key: "contact", value: { email: "sanctuarymultipurpose@gmail.com", phone: "", whatsapp: "", address: "Gowon Estate, 11th Road Shopping Centre, Lagos 100276", hours: "Monday to Friday 8am–6pm, Saturday 9am–2pm" } }],
  });
  if (!(await db.deliveryRate.count()) && !(await db.setting.findUnique({ where: { key: "delivery" } })))
    await db.deliveryRate.createMany({ data: [{ state: "Lagos", feeKobo: 80_000, eta: "1–2 working days" }, { state: "FCT", feeKobo: 100_000, eta: "2–4 working days" }] });
  const agriculture = await db.category.findUnique({ where: { slug: "agriculture" } });
  if (agriculture && !(await db.product.findUnique({ where: { sku: "AGR-RICE-025" } })))
    await db.product.create({
      data: {
        slug: "premium-parboiled-rice", sku: "AGR-RICE-025", name: "Premium Parboiled Rice", unit: "25 kg bag", priceKobo: 1_850_000, stock: 0, weightGrams: 25_000, categoryId: agriculture.id,
        status: "DRAFT", // goes live once someone has checked the price, entered the stock and added a photo of the real bag
        description: "High-quality parboiled long grain rice, cleaned and bagged for retail and wholesale.\n\n25 kg jute sack. Long grain, with few broken grains.",
        images: { create: [{ url: "/images/farm.webp", position: 0 }] },
      },
    });
}
