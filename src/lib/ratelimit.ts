import { db } from "./db";
import { sha256 } from "./crypto";

// Fixed-window attempt counter kept in the database, so every server instance sees the same numbers.
export async function rateLimit(name: string, limit: number, windowMs: number): Promise<{ ok: boolean; retryAfter: number }> {
  const key = sha256(name);
  const now = new Date();
  await db.rateLimit.deleteMany({ where: { key, resetAt: { lte: now } } }); // window over: start again
  const row = await db.rateLimit.upsert({
    where: { key },
    create: { key, count: 1, resetAt: new Date(now.getTime() + windowMs) },
    update: { count: { increment: 1 } },
  });
  return row.count <= limit ? { ok: true, retryAfter: 0 } : { ok: false, retryAfter: Math.max(1, Math.ceil((row.resetAt.getTime() - now.getTime()) / 1000)) };
}

/** Housekeeping, run by the daily job. */
export const clearExpiredLimits = () => db.rateLimit.deleteMany({ where: { resetAt: { lte: new Date() } } });
