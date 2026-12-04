import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { naira } from "@/lib/config";
import { fail, handler, json, limited } from "@/lib/http";
import { sendMail } from "@/lib/mail";
import { esc } from "@/lib/mail-text";
import { verifyPassword } from "@/lib/password";
import { fromKobo, toKobo } from "@/lib/repayment";
import { lockSavings, savingsPosition } from "@/lib/savings";
import { requireApiUser } from "@/lib/session";

const schema = z.object({
  amount: z.coerce.number().min(100, "Minimum withdrawal is ₦100").max(100_000_000).multipleOf(0.01),
  bankName: z.string().trim().min(2, "Enter your bank's name").max(80),
  accountName: z.string().trim().min(2, "Enter the account name").max(120),
  accountNumber: z.string().trim().regex(/^\d{10}$/, "The account number must be 10 digits"),
  password: z.string().min(1, "Enter your password").max(128),
});

// A request only. Nothing leaves the balance until an admin has sent the money and records it.
export const POST = handler(async (req) => {
  const user = await requireApiUser();
  // This also caps password guessing from a signed-in browser.
  const rl = limited(req, "withdraw", 6, 15 * 60_000, user.id);
  if (rl) return rl;
  const d = schema.parse(await req.json());

  // Money going out needs the password again, so an unattended signed-in phone isn't enough.
  if (!(await verifyPassword(user.passwordHash, d.password))) {
    await audit(req, user.id, "withdrawal.wrong_password", "User", user.id);
    return fail("That password is not correct", 403);
  }

  const result = await db.$transaction(
    async (tx) => {
      await lockSavings(tx, user.id);
      const p = await savingsPosition(user.id, tx);
      if (toKobo(d.amount) > p.available) return { available: p.available };
      const w = await tx.withdrawal.create({
        data: { userId: user.id, amount: d.amount, bankName: d.bankName, accountName: d.accountName, accountNumber: d.accountNumber },
      });
      return { id: w.id };
    },
    { timeout: 20_000 },
  );
  if (!result.id) return fail(`You can withdraw up to ${naira(fromKobo(result.available!))} right now`, 422);

  await audit(req, user.id, "withdrawal.requested", "Withdrawal", result.id, { amount: d.amount });
  await sendMail(
    user.email,
    "Kratos Vault: withdrawal requested",
    `<p>Hello ${esc(user.firstName)},</p><p>A withdrawal of ${naira(d.amount)} to ${esc(d.bankName)}, account ending ${d.accountNumber.slice(-4)}, was requested on your account.</p><p>If this wasn't you, cancel it on your Savings page, change your password and contact us at once.</p>`,
  );
  return json({ ok: true, id: result.id }, 201);
});
