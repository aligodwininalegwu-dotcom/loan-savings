import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { fail, handler, json } from "@/lib/http";
import { summarise, toKobo } from "@/lib/repayment";
import { requireApiUser } from "@/lib/session";

const schema = z.object({ decision: z.enum(["VERIFIED", "REJECTED"]), note: z.string().trim().max(500).optional() });

export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handler(async (r) => {
    const route = await params;
    const admin = await requireApiUser({ admin: true });
    const { decision, note } = schema.parse(await r.json());
    if (decision === "REJECTED" && !note) return fail("Give a reason for rejecting", 422);

    const result = await db.$transaction(
      async (tx) => {
        const rep = await tx.repayment.findUnique({ where: { id: route.id } });
        if (!rep) return "gone" as const;
        // Writing to the loan row first locks it, so two payments on one loan are checked one after the other.
        await tx.loanApplication.update({ where: { id: rep.loanApplicationId }, data: { version: { increment: 1 } } });
        const loan = await tx.loanApplication.findUniqueOrThrow({ where: { id: rep.loanApplicationId }, include: { installments: true, repayments: true } });
        const current = loan.repayments.find((x) => x.id === rep.id)!;
        if (current.status !== "PENDING") return "gone" as const;
        const before = summarise(loan);
        if (decision === "VERIFIED" && toKobo(current.amount) > before.outstanding) return "over" as const;
        await tx.repayment.update({ where: { id: rep.id }, data: { status: decision, adminNote: note, verifiedBy: admin.id, verifiedAt: new Date() } });
        const cleared = decision === "VERIFIED" && toKobo(current.amount) === before.outstanding;
        if (cleared) await tx.loanApplication.update({ where: { id: loan.id }, data: { closedAt: new Date() } });
        return { amount: current.amount.toString(), cleared };
      },
      { timeout: 20_000 },
    );

    if (result === "gone") return fail("Already reviewed or not found", 409);
    if (result === "over") return fail("This payment is more than the amount still owed. Reject it with a note instead.", 409);
    await audit(r, admin.id, `repayment.${decision.toLowerCase()}`, "Repayment", route.id, { amount: result.amount, loanCleared: result.cleared });
    return json({ ok: true, cleared: result.cleared });
  })(req);
