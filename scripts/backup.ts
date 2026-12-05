// npm run backup  -  saves an encrypted copy of the whole database to this computer.
import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "fs";
import { homedir } from "os";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { loadEnv, open, readAll, seal } from "./backup-lib";

loadEnv();
const KEEP = 30;
// Outside the project and OneDrive, so backups are not copied to the same places as the key.
const dir = process.env.BACKUP_DIR || path.join(homedir(), "KratosVaultBackups");

async function main() {
  const db = new PrismaClient();
  try {
    const tables = await readAll(db);
    const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 19);
    const file = path.join(dir, `kratos-${stamp}.kvbak`);
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, seal({ takenAt: new Date().toISOString(), tables }), { flag: "wx" });
    open(readFileSync(file)); // prove it can be read back before calling it a success

    const old = readdirSync(dir).filter((f) => /^kratos-.*\.kvbak$/.test(f)).sort().slice(0, -KEEP);
    for (const f of old) unlinkSync(path.join(dir, f));

    const count = (t: keyof typeof tables) => tables[t].length;
    console.log(`Backup saved: ${file}`);
    console.log(`${count("user")} users, ${count("savingsTransaction")} deposits, ${count("loanApplication")} loan applications, ${count("repayment")} repayments, ${count("withdrawal")} withdrawals, ${count("storedFile")} files`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error("BACKUP FAILED: " + e.message.split("\n").filter(Boolean).slice(-2).join(" "));
  process.exit(1);
});
