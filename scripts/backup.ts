// npm run backup  -  saves an encrypted copy of the whole database to this computer.
// Retries if the network drops. If it still fails, a note appears on the Desktop.
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } from "fs";
import { homedir } from "os";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { loadEnv, open, readAll, seal } from "./backup-lib";

loadEnv();
const KEEP = 30;
const ATTEMPTS = 5;
// The first copy stays outside the project. BACKUP_COPY_DIR (optional, in .env) gets a second copy, e.g. in OneDrive or on a flash drive.
const dir = process.env.BACKUP_DIR || path.join(homedir(), "KratosVaultBackups");
// On the Desktop, where it will be seen (OneDrive's Desktop if this PC uses it).
const desktop = [process.env.OneDrive, homedir()].filter(Boolean).map((d) => path.join(d as string, "Desktop")).find((d) => existsSync(d)) ?? homedir();
const alert = path.join(desktop, "Kratos Vault backup FAILED.txt");

function log(line: string) {
  console.log(line);
  mkdirSync(dir, { recursive: true });
  appendFileSync(path.join(dir, "backup-log.txt"), `${new Date().toLocaleString("en-GB")}  ${line}\r\n`);
}

function prune(folder: string) {
  const old = readdirSync(folder).filter((f) => /^kratos-.*\.kvbak$/.test(f)).sort().slice(0, -KEEP);
  for (const f of old) unlinkSync(path.join(folder, f));
}

/** Copies every backup the second folder doesn't have yet. A problem here never loses the local backup. */
function copyElsewhere() {
  const to = process.env.BACKUP_COPY_DIR;
  if (!to) return;
  try {
    mkdirSync(to, { recursive: true });
    const have = new Set(readdirSync(to));
    const missing = readdirSync(dir).filter((f) => /^kratos-.*\.kvbak$/.test(f) && !have.has(f));
    for (const f of missing) copyFileSync(path.join(dir, f), path.join(to, f));
    prune(to);
    log(`Copied ${missing.length} backup(s) to ${to}`);
  } catch (e) {
    log(`Second copy FAILED (${to}): ${(e as Error).message}`);
  }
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

    prune(dir);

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
      copyElsewhere();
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
