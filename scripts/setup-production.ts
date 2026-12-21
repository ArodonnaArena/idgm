/**
 * First-time setup of a real database. Safe to run again; it only adds what is missing and never deletes anything.
 *   npm run setup                          categories, contact details, delivery prices and the rice (as a draft)
 *   npm run setup -- --admin you@mail.com  also makes that (already signed-up) person an admin
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { pgConfig } from "../src/lib/db-config";
import { addStarter } from "../prisma/starter";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Set DATABASE_URL first.");
  console.log(`Database: ${new URL(url).hostname}`);
  const db = new PrismaClient({ adapter: new PrismaPg(pgConfig(url)) });
  try {
    await addStarter(db);
    console.log("✓ Starting content ready");
    const i = process.argv.indexOf("--admin");
    if (i === -1) return;
    const email = process.argv[i + 1]?.trim().toLowerCase();
    if (!email) throw new Error("Write the email after --admin.");
    const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true, role: true } });
    if (!user) throw new Error("No account has that email. Sign up on the website with it, then run this again.");
    if (user.role === "ADMIN") return console.log("✓ Already an admin");
    await db.$transaction([
      db.user.update({ where: { id: user.id }, data: { role: "ADMIN" } }),
      db.auditLog.create({ data: { action: "user.role", targetType: "user", targetId: user.id, details: { name: user.name, from: user.role, to: "ADMIN" } } }),
    ]);
    console.log("✓ That person is now an admin");
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(`✗ ${e instanceof Error ? e.message : e}`);
  process.exit(1);
});
