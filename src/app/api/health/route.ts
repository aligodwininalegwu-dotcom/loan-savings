import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Reports which runtime pieces work. Reveals no secrets, only error messages.
export async function GET() {
  const out: Record<string, string> = { node: process.version };
  try {
    const { hashPassword } = await import("@/lib/password");
    await hashPassword("Health#Check1");
    out.argon2 = "ok";
  } catch (e) {
    out.argon2 = "FAIL: " + String((e as Error).message).slice(0, 300);
  }
  try {
    const { db } = await import("@/lib/db");
    await db.$queryRaw`SELECT 1`;
    out.db = "ok";
  } catch (e) {
    out.db = "FAIL: " + String((e as Error).message).slice(0, 400);
  }
  out.encryptionKey = process.env.ENCRYPTION_KEY ? "set" : "MISSING";
  out.databaseUrl = process.env.DATABASE_URL ? "set" : "MISSING";
  return NextResponse.json(out);
}
