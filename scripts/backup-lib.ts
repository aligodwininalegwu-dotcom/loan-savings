// Encrypted backup format shared by backup.ts and restore.ts.
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";
import { existsSync, readFileSync } from "fs";
import { gunzipSync, gzipSync } from "zlib";
import type { Prisma, PrismaClient } from "@prisma/client";

/** Tables in the order they must be restored (parents first). Sign-in sessions and reset links are left out on purpose. */
export const TABLES = [
  "user", "savingsAccount", "savingsTransaction", "loanApplication", "installment", "repayment",
  "withdrawal", "guarantor", "document", "facialVerification", "storedFile", "companyAccount", "notification", "auditLog",
] as const;
export type Table = (typeof TABLES)[number];
export type Backup = { takenAt: string; tables: Record<Table, Record<string, unknown>[]> };

const MAGIC = Buffer.from("KVB1");

/** Reads .env without overriding values already set in the shell. */
export function loadEnv() {
  if (!existsSync(".env")) return;
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
  }
}

export function backupKey() {
  const key = Buffer.from(process.env.BACKUP_KEY ?? "", "base64");
  if (key.length !== 32) throw new Error("BACKUP_KEY is missing or wrong. It must be the same key that made the backup (32 bytes, base64) in .env");
  return key;
}

/** Reads every table in one consistent snapshot. */
export async function readAll(db: PrismaClient): Promise<Backup["tables"]> {
  return db.$transaction(
    async (tx) => {
      const out = {} as Backup["tables"];
      for (const t of TABLES) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const model = (tx as any)[t];
        const rows: Record<string, unknown>[] = [];
        // Files are large, so fetch them a few at a time.
        const size = t === "storedFile" ? 20 : 500;
        const idField = t === "storedFile" ? "key" : "id";
        for (let skip = 0; ; skip += size) {
          const page = await model.findMany({ skip, take: size, orderBy: { [idField]: "asc" } });
          rows.push(...page.map((r: Record<string, unknown>) => (t === "storedFile" ? { ...r, data: Buffer.from(r.data as Uint8Array).toString("base64") } : r)));
          if (page.length < size) break;
        }
        out[t] = JSON.parse(JSON.stringify(rows)); // dates and decimals become strings
      }
      return out;
    },
    { isolationLevel: "RepeatableRead" as Prisma.TransactionIsolationLevel, maxWait: 30_000, timeout: 600_000 },
  );
}

export function seal(backup: Backup): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", backupKey(), iv);
  const body = Buffer.concat([c.update(gzipSync(JSON.stringify(backup))), c.final()]);
  return Buffer.concat([MAGIC, iv, c.getAuthTag(), body]);
}

export function open(file: Buffer): Backup {
  if (!file.subarray(0, 4).equals(MAGIC)) throw new Error("That is not a Kratos Vault backup file");
  const d = createDecipheriv("aes-256-gcm", backupKey(), file.subarray(4, 16));
  d.setAuthTag(file.subarray(16, 32));
  try {
    return JSON.parse(gunzipSync(Buffer.concat([d.update(file.subarray(32)), d.final()])).toString("utf8"));
  } catch {
    throw new Error("Could not open the backup: wrong BACKUP_KEY, or the file is damaged");
  }
}

export async function restoreInto(db: PrismaClient, backup: Backup) {
  if ((await db.user.count()) > 0) throw new Error("The target database already has users. Restore only into an EMPTY database.");
  await db.$transaction(
    async (tx) => {
      for (const t of TABLES) {
        let rows = backup.tables[t] ?? [];
        if (t === "storedFile") rows = rows.map((r) => ({ ...r, data: Buffer.from(r.data as string, "base64") }));
        if (t === "auditLog") rows = rows.map((r) => (r.metadata === null ? (({ metadata: _, ...rest }) => rest)(r) : r));
        const size = t === "storedFile" ? 20 : 500;
        for (let i = 0; i < rows.length; i += size) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await (tx as any)[t].createMany({ data: rows.slice(i, i + size) });
        }
      }
    },
    { maxWait: 30_000, timeout: 600_000 },
  );
}
