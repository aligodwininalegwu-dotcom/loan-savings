import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { fail, handler, json } from "@/lib/http";
import { buildSchedule, fromKobo, lagosDay, toKobo, totalWithInterest } from "@/lib/repayment";
import { requireApiUser } from "@/lib/session";

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("payout"),
    interestPercent: z.coerce.number().min(0).max(100).multipleOf(0.01),
    installments: z.coerce.number().int().min(1).max(104),
    frequency: z.enum(["WEEKLY", "MONTHLY"]),
    paidOutOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the payout date"),
    reference: z.string().trim().max(80).optional(),
  }),
  z.object({ action: z.literal("cancel"), note: z.string().trim().min(3, "Give a reason").max(500) }),
]);

// Records that the admin has ALREADY sent the money (the app itself moves no money), or cancels an unpaid approval.
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handler(async (r) => {
    const route = await params;
    const admin = await requireApiUser({ admin: true });
    const body = schema.parse(await r.json());
    const waiting = { id: route.id, status: "APPROVED" as const, disbursedAt: null };

    if (body.action === "cancel") {
      const upd = await db.loanApplication.updateMany({ where: waiting, data: { status: "REJECTED", adminNote: body.note, reviewedBy: admin.id, reviewedAt: new Date() } });
      if (upd.count !== 1) return fail("This loan can no longer be cancelled", 409);
      await audit(r, admin.id, "loan.approval_cancelled", "LoanApplication", route.id);
      return json({ ok: true });
    }

    const paidOutOn = new Date(body.paidOutOn + "T12:00:00Z");
    if (Number.isNaN(paidOutOn.getTime()) || body.paidOutOn > lagosDay()) return fail("The payout date can't be in the future", 422);

    const done = await db.$transaction(
      async (tx) => {
        const loan = await tx.loanApplication.findFirst({ where: waiting });
        if (!loan) return null;
        const total = totalWithInterest(toKobo(loan.amountRequested), body.interestPercent);
        // Guarded update: only one of two simultaneous clicks can win.
        const upd = await tx.loanApplication.updateMany({
          where: waiting,
          data: {
            disbursedAt: paidOutOn,
            disbursedBy: admin.id,
            payoutReference: body.reference || null,
            interestPercent: body.interestPercent,
            totalRepayable: fromKobo(total),
            frequency: body.frequency,
          },
        });
        if (upd.count !== 1) return null;
        await tx.installment.createMany({
          data: buildSchedule(total, body.installments, body.frequency, paidOutOn).map((i) => ({
            loanApplicationId: loan.id,
            number: i.number,
            dueDate: i.dueDate,
            amount: fromKobo(i.amountKobo),
          })),
        });
        return fromKobo(total);
      },
      { timeout: 20_000 },
    );
    if (done === null) return fail("Already paid out or not found", 409);
    await audit(r, admin.id, "loan.paid_out", "LoanApplication", route.id, { totalRepayable: done, interestPercent: body.interestPercent, installments: body.installments, frequency: body.frequency });
    return json({ ok: true });
  })(req);
