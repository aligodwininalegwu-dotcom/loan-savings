import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { config, naira } from "@/lib/config";
import { fail, handler, json } from "@/lib/http";
import { notifyAdmins, notifyUser, personName } from "@/lib/notify";
import { esc } from "@/lib/mail-text";
import { toKobo } from "@/lib/repayment";
import { lockSavings, savingsPosition } from "@/lib/savings";
import { requireApiUser } from "@/lib/session";

const schema = z.object({ decision: z.enum(["PAID", "REJECTED"]), note: z.string().trim().max(500).optional(), reference: z.string().trim().max(80).optional() });

// PAID means the admin has ALREADY sent the money from the company bank. The app moves no money.
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handler(async (r) => {
    const route = await params;
    const admin = await requireApiUser({ admin: true });
    const { decision, note, reference } = schema.parse(await r.json());
    if (decision === "REJECTED" && !note) return fail("Give a reason for rejecting", 422);

    const result = await db.$transaction(
      async (tx) => {
        const found = await tx.withdrawal.findUnique({ where: { id: route.id } });
        if (!found) return "gone" as const;
        await lockSavings(tx, found.userId);
        const w = await tx.withdrawal.findUniqueOrThrow({ where: { id: route.id }, include: { user: true } });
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

    await audit(r, admin.id, `withdrawal.${decision.toLowerCase()}`, "Withdrawal", route.id, { amount: result.amount.toString() });
    const amount = naira(result.amount.toString());
    const last4 = result.accountNumber.slice(-4);
    await notifyUser(result.userId, decision === "PAID"
      ? { title: "Withdrawal sent", body: `${amount} has been sent to ${result.bankName} ····${last4}.`, href: "/dashboard/withdraw", email: { subject: "your withdrawal has been sent", text: `${amount} has been sent to ${esc(result.bankName)}, account ending ${last4}.` } }
      : { title: "Withdrawal not approved", body: `${amount}: ${note}. The money stays in your savings.`, href: "/dashboard/withdraw", email: { subject: "your withdrawal was not approved", text: `Your withdrawal of ${amount} was not approved. Reason: ${esc(note!)}<br><br>The money stays in your savings.` } });
    await notifyAdmins({ title: `Withdrawal ${decision === "PAID" ? "sent" : "rejected"}`, body: `${amount} for ${personName(result.user)}.`, href: "/admin/withdrawals" });
    return json({ ok: true });
  })(req);
