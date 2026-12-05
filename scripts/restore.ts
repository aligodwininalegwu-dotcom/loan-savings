// npm run restore -- "path\to\file.kvbak"
// Loads a backup into the database named by RESTORE_DATABASE_URL, which must be EMPTY with the tables created
// (run `npx prisma migrate deploy` against it first). It never writes over the live database.
import { readFileSync } from "fs";
import { PrismaClient } from "@prisma/client";
import { loadEnv, open, restoreInto } from "./backup-lib";

loadEnv();

async function main() {
  const file = process.argv[2];
  const url = process.env.RESTORE_DATABASE_URL;
  if (!file) throw new Error('Give the backup file: npm run restore -- "path\\to\\file.kvbak"');
  if (!url) throw new Error("Set RESTORE_DATABASE_URL to the new, empty database");
  const backup = open(readFileSync(file));
  const db = new PrismaClient({ datasources: { db: { url } } });
  try {
    await restoreInto(db, backup);
    console.log(`Restored the backup taken ${backup.takenAt}: ${backup.tables.user.length} users.`);
    console.log("Everyone must sign in again.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error("RESTORE FAILED: " + e.message);
  process.exit(1);
});
