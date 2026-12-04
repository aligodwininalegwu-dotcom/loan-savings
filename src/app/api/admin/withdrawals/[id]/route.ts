import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { config, naira } from "@/lib/config";
import { fail, handler, json } from "@/lib/http";
import { sendMail } from "@/lib/mail";
import { esc } from "@/lib/mail-text";
import { toKobo } from "@/lib/repayment";
import { lockSavings, savingsPosition } from "@/lib/savings";
import { requireApiUser } from "@/lib/session";

const schema = z.object({ decision: z.enum(["PAID", "REJECTED"]), note: z.string().trim().max(500).optional(), reference: z.string().trim().max(80).optional() });

// PAID means the admin has ALREADY sent the money from the company bank. The app moves no money.
export const POST = (req: Request, { params }: { params: { id: string } }) =>
  handler(async (r) => {
    const admin = await requireApiUser({ admin: true });
    const { decision, note, reference } = schema.parse(await r.json());
    if (decision === "REJECTED" && !note) return fail("Give a reason for rejecting", 422);

    const result = await db.$transaction(
      async (tx) => {
        const found = await tx.withdrawal.findUnique({ where: { id: params.id } });
        if (!found) return "gone" as const;
        await lockSavings(tx, found.userId);
        const w = await tx.withdrawal.findUniqueOrThrow({ where: { id: params.id }, include: { user: true } });
        if (w.status !== "PENDING") return "gone" as const;
        if (decision === "PAID") {
          const p = await savingsPosition(w.userId, tx);
          // After paying, the balance must not go below zero, or below the loan minimum while a loan is open.
          const mustRemain = p.hasOpenLoan ? toKobo(config.minSavingsForLoan) : 0;
          if (p.balance - toKobo(w.amount) < mustRemain) return "short" as const;
          await tx.savingsAccount.update({ where: { userId: w.userId }, data: { balance: { decrement: w.amount } } });
        }
        await tx.withdrawal.update({
          where: { id: w.id },
          data: { status: decision, adminNote: note || null, payoutReference: reference || null, reviewedBy: admin.id, reviewedAt: new Date() },
        });
        return w;
      },
      { timeout: 20_000 },
    );
    if (result === "gone") return fail("Already handled, cancelled or not found", 409);
    if (result === "short") return fail("The customer's savings no longer cover this. Reject it with a note.", 409);

    await audit(r, admin.id, `withdrawal.${decision.toLowerCase()}`, "Withdrawal", params.id, { amount: result.amount.toString() });
    await sendMail(
      result.user.email,
      decision === "PAID" ? "Kratos Vault: your withdrawal has been sent" : "Kratos Vault: your withdrawal was not approved",
      decision === "PAID"
        ? `<p>Hello ${esc(result.user.firstName)},</p><p>${naira(result.amount.toString())} has been sent to ${esc(result.bankName)}, account ending ${result.accountNumber.slice(-4)}.</p>`
        : `<p>Hello ${esc(result.user.firstName)},</p><p>Your withdrawal of ${naira(result.amount.toString())} was not approved. Reason: ${esc(note!)}</p><p>The money stays in your savings.</p>`,
    );
    return json({ ok: true });
  })(req);
