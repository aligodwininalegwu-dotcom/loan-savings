// npm run backup  -  saves an encrypted copy of the whole database to this computer.
// Retries if the network drops. If it still fails, a note appears next to the project folder (the Desktop).
import { appendFileSync, mkdirSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } from "fs";
import { homedir } from "os";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { loadEnv, open, readAll, seal } from "./backup-lib";

loadEnv();
const KEEP = 30;
const ATTEMPTS = 5;
// Outside the project and OneDrive, so backups are not copied to the same places as the key.
const dir = process.env.BACKUP_DIR || path.join(homedir(), "KratosVaultBackups");
const alert = path.resolve("..", "Kratos Vault backup FAILED.txt");

function log(line: string) {
  console.log(line);
  mkdirSync(dir, { recursive: true });
  appendFileSync(path.join(dir, "backup-log.txt"), `${new Date().toLocaleString("en-GB")}  ${line}\r\n`);
}

async function backupOnce() {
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
    log(`Backup saved: ${file} (${count("user")} users, ${count("savingsTransaction")} deposits, ${count("loanApplication")} loan applications, ${count("repayment")} repayments, ${count("withdrawal")} withdrawals, ${count("storedFile")} files)`);
  } finally {
    await db.$disconnect();
  }
}

async function main() {
  for (let attempt = 1; ; attempt++) {
    try {
      await backupOnce();
      rmSync(alert, { force: true });
      return;
    } catch (e) {
      const reason = (e as Error).message.split("\n").filter(Boolean).slice(-2).join(" ");
      log(`Attempt ${attempt} of ${ATTEMPTS} failed: ${reason}`);
      if (attempt === ATTEMPTS) {
        log("BACKUP FAILED");
        writeFileSync(alert, `The last Kratos Vault backup failed on ${new Date().toLocaleString("en-GB")}.\r\n\r\nReason: ${reason}\r\n\r\nCheck your internet, then double-click "Backup Kratos Vault" in the LoanSavings folder.\r\nThis note disappears after the next successful backup.\r\n`);
        process.exit(1);
      }
      await new Promise((r) => setTimeout(r, 30_000));
    }
  }
}

main();
