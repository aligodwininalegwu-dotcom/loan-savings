import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { fail, handler, json } from "@/lib/http";
import { requireApiUser } from "@/lib/session";

const schema = z.object({ note: z.string().trim().min(3, "Give a reason").max(400) });

// Undo a payment the admin typed in by mistake. The record stays (for the audit trail) but no longer counts.
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handler(async (r) => {
    const route = await params;
    const admin = await requireApiUser({ admin: true });
    const { note } = schema.parse(await r.json());
    const done = await db.$transaction(
      async (tx) => {
        const p = await tx.repayment.findUnique({ where: { id: route.id } });
        if (!p) return null;
        await tx.loanApplication.update({ where: { id: p.loanApplicationId }, data: { version: { increment: 1 } } });
        const upd = await tx.repayment.updateMany({
          where: { id: p.id, recordedByAdmin: true, status: "VERIFIED" },
          data: { status: "REJECTED", adminNote: `Reversed: ${note}`, verifiedBy: admin.id, verifiedAt: new Date() },
        });
        if (upd.count !== 1) return null;
        await tx.loanApplication.update({ where: { id: p.loanApplicationId }, data: { closedAt: null } }); // money is owed again
        return p.amount.toString();
      },
      { timeout: 20_000 },
    );
    if (done === null) return fail("Only a payment you recorded yourself, and not already reversed, can be reversed", 409);
    await audit(r, admin.id, "repayment.reversed", "Repayment", route.id, { amount: done, reason: note });
    return json({ ok: true });
  })(req);
