import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";

const db = new PrismaClient();

async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? "admin@example.com").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password) throw new Error("Set SEED_ADMIN_PASSWORD in .env first");
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  await db.user.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash, firstName: "Admin", lastName: "User", phone: "08000000000", role: "ADMIN", isEmailVerified: true },
  });
  console.log(`Admin ready: ${email}. You will be forced to set up 2FA on first login.`);
}

main().finally(() => db.$disconnect());
