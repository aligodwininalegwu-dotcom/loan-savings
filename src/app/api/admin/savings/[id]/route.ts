import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { fail, handler, json } from "@/lib/http";
import { requireApiUser } from "@/lib/session";

const schema = z.object({ decision: z.enum(["VERIFIED", "REJECTED"]), note: z.string().trim().max(500).optional() });

export const POST = (req: Request, { params }: { params: { id: string } }) =>
  handler(async (r) => {
    const admin = await requireApiUser({ admin: true });
    const { decision, note } = schema.parse(await r.json());
    if (decision === "REJECTED" && !note) return fail("Give a reason for rejecting", 422);

    const out = await db.$transaction(async (tx) => {
      // updateMany with a PENDING guard: two admins clicking at once can't credit twice.
      const upd = await tx.savingsTransaction.updateMany({
        where: { id: params.id, status: "PENDING" },
        data: { status: decision, adminNote: note, verifiedBy: admin.id, verifiedAt: new Date() },
      });
      if (upd.count !== 1) return null;
      const t = await tx.savingsTransaction.findUniqueOrThrow({ where: { id: params.id } });
      if (decision === "VERIFIED") {
        await tx.savingsAccount.upsert({
          where: { userId: t.userId },
          update: { balance: { increment: t.amount } },
          create: { userId: t.userId, balance: t.amount },
        });
      }
      return t;
    });
    if (!out) return fail("Already reviewed or not found", 409);
    await audit(r, admin.id, `savings.${decision.toLowerCase()}`, "SavingsTransaction", params.id, { amount: out.amount.toString() });
    return json({ ok: true });
  })(req);
