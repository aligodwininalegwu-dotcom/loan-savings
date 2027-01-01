import { createHmac, timingSafeEqual } from "crypto";
import { db } from "./db";
import { config, naira } from "./config";
import { notifyUser } from "./notify";

const DAY = 86400_000;
/** A week, less a few hours so a daily job that runs slightly early still counts. */
const EVERY = 7 * DAY - 3 * 3600_000;
const PER_RUN = 100; // keeps within the function time limit and Gmail's daily allowance

/** Signature for the unsubscribe link, so nobody can switch off someone else's reminders. */
export function unsubscribeSignature(userId: string) {
  const key = process.env.ENCRYPTION_KEY;
  if (!key) throw new Error("ENCRYPTION_KEY is not set");
  return createHmac("sha256", key).update(`unsubscribe:${userId}`).digest("base64url");
}

export function validSignature(userId: string, sig: string) {
  const a = Buffer.from(sig);
  const b = Buffer.from(unsubscribeSignature(userId));
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Customers who have not saved: no deposit verified or waiting. A rejected one doesn't count as saving. */
const due = (now: Date) => ({
  role: "USER" as const,
  isActive: true,
  deletedAt: null,
  remindersOptOut: false,
  isEmailVerified: true,
  createdAt: { lte: new Date(now.getTime() - EVERY) },
  savingsTransactions: { none: { status: { in: ["PENDING" as const, "VERIFIED" as const] } } },
  OR: [{ lastSavingsReminderAt: null }, { lastSavingsReminderAt: { lte: new Date(now.getTime() - EVERY) } }],
});

export async function sendSavingsReminders(now = new Date()) {
  const users = await db.user.findMany({ where: due(now), select: { id: true }, orderBy: { lastSavingsReminderAt: { sort: "asc", nulls: "first" } }, take: PER_RUN });
  let sent = 0;
  for (let i = 0; i < users.length; i += 5) {
    await Promise.all(
      users.slice(i, i + 5).map(async ({ id }) => {
        // Claim first: if the job runs twice at once, only one of them sends.
        const claimed = await db.user.updateMany({ where: { id, ...due(now) }, data: { lastSavingsReminderAt: now } });
        if (claimed.count !== 1) return;
        const stop = `${config.appUrl}/unsubscribe?u=${id}&s=${unsubscribeSignature(id)}`;
        await notifyUser(id, {
          title: "Start your savings",
          body: `Make your first deposit. Loans open once you have ${naira(config.minSavingsForLoan)} saved.`,
          href: "/dashboard/savings",
          email: {
            subject: "start saving this week",
            text: `You haven't made your first deposit yet. Even a small one gets you started, and once your verified savings reach ${naira(config.minSavingsForLoan)} you can apply for a loan.<br><br><a href="${config.appUrl}/dashboard/savings">Add to your savings</a><br><br><small>You get this once a week until you start saving. <a href="${stop}">Stop these reminders</a>.</small>`,
          },
        });
        sent++;
      }),
    );
  }
  return sent;
}
