import { NextResponse } from "next/server";
import { sendSavingsReminders } from "@/lib/reminders";
import { clearExpiredLimits } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Run once a day by Vercel Cron (vercel.json). Each person is emailed at most once a week, however often it is called.
// If CRON_SECRET is set in the environment, Vercel sends it and everyone else is refused.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  try {
    await sendSavingsReminders();
    await clearExpiredLimits();
    return NextResponse.json({ ok: true }); // no counts: this address is public
  } catch (e) {
    console.error("[reminders]", (e as Error).message);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
