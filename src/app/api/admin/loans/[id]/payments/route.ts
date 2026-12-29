import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { naira } from "@/lib/config";
import { fail, handler, json } from "@/lib/http";
import { fromKobo, lagosDay, summarise, toKobo } from "@/lib/repayment";
import { requireApiUser } from "@/lib/session";

const schema = z.object({
  amount: z.coerce.number().positive("Enter the amount received").max(100_000_000).multipleOf(0.01),
  method: z.enum(["CASH", "TRANSFER", "OTHER"]),
  paidOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the date received"),
  reference: z.string().trim().max(80).optional(),
});

// Admin records money already received (cash, or a transfer the customer never uploaded). Counts immediately.
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handler(async (r) => {
    const route = await params;
    const admin = await requireApiUser({ admin: true });
    const b = schema.parse(await r.json());
    const paidOn = new Date(b.paidOn + "T12:00:00Z");
    if (Number.isNaN(paidOn.getTime()) || b.paidOn > lagosDay()) return fail("The date received can't be in the future", 422);

    const result = await db.$transaction(
      async (tx) => {
        const found = await tx.loanApplication.findFirst({ where: { id: route.id, disbursedAt: { not: null } }, select: { id: true } });
        if (!found) return { error: "Loan not found", status: 404 };
        // Writing to the loan row first locks it against other payments being counted at the same time.
        const loan = await tx.loanApplication.update({ where: { id: found.id }, data: { version: { increment: 1 } }, include: { installments: true, repayments: true } });
        if (b.paidOn < lagosDay(loan.disbursedAt!)) return { error: "That date is before the loan was paid out", status: 422 };
        const s = summarise(loan);
        if (s.outstanding === 0) return { error: "This loan is already fully repaid", status: 409 };
        if (toKobo(b.amount) > s.outstanding) return { error: `That is more than the ${naira(fromKobo(s.outstanding))} still owed`, status: 422 };
        const twin = loan.repayments.some(
          (p) => p.recordedByAdmin && p.status === "VERIFIED" && toKobo(p.amount) === toKobo(b.amount) && p.method === b.method && Date.now() - p.createdAt.getTime() < 60_000,
        );
        if (twin) return { error: "The same payment was recorded a moment ago. Wait a minute if this is a second one.", status: 409 };

        const p = await tx.repayment.create({
          data: {
            loanApplicationId: loan.id,
            userId: loan.userId,
            amount: b.amount,
            method: b.method,
            paidOn,
            reference: b.reference || null,
            recordedByAdmin: true,
            status: "VERIFIED",
            verifiedBy: admin.id,
            verifiedAt: new Date(),
          },
        });
        const cleared = toKobo(b.amount) === s.outstanding;
        if (cleared) await tx.loanApplication.update({ where: { id: loan.id }, data: { closedAt: new Date() } });
        return { id: p.id, cleared };
      },
      { timeout: 20_000 },
    );

    if ("error" in result) return fail(result.error!, result.status);
    await audit(r, admin.id, "repayment.recorded_by_admin", "Repayment", result.id, { amount: b.amount, method: b.method, paidOn: b.paidOn, loanCleared: result.cleared });
    return json({ ok: true, id: result.id, cleared: result.cleared }, 201);
  })(req);
