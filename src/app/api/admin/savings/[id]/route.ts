import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { fail, handler, json } from "@/lib/http";
import { naira } from "@/lib/config";
import { esc } from "@/lib/mail-text";
import { notifyAdmins, notifyUser, personName } from "@/lib/notify";
import { requireApiUser } from "@/lib/session";

const schema = z.object({ decision: z.enum(["VERIFIED", "REJECTED"]), note: z.string().trim().max(500).optional() });

export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handler(async (r) => {
    const route = await params;
    const admin = await requireApiUser({ admin: true });
    const { decision, note } = schema.parse(await r.json());
    if (decision === "REJECTED" && !note) return fail("Give a reason for rejecting", 422);

    const out = await db.$transaction(async (tx) => {
      // updateMany with a PENDING guard: two admins clicking at once can't credit twice.
      const upd = await tx.savingsTransaction.updateMany({
        where: { id: route.id, status: "PENDING" },
        data: { status: decision, adminNote: note, verifiedBy: admin.id, verifiedAt: new Date() },
      });
      if (upd.count !== 1) return null;
      const t = await tx.savingsTransaction.findUniqueOrThrow({ where: { id: route.id } });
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
    await audit(r, admin.id, `savings.${decision.toLowerCase()}`, "SavingsTransaction", route.id, { amount: out.amount.toString() });
    const who = await db.user.findUnique({ where: { id: out.userId }, select: { firstName: true, lastName: true } });
    const amount = naira(out.amount.toString());
    await notifyUser(out.userId, decision === "VERIFIED"
      ? { title: "Deposit verified", body: `${amount} has been added to your savings.`, href: "/dashboard/savings", email: { subject: "your deposit was verified", text: `Your deposit of ${amount} has been verified and added to your savings.` } }
      : { title: "Deposit not accepted", body: `${amount}: ${note}`, href: "/dashboard/savings", email: { subject: "your deposit was not accepted", text: `Your deposit of ${amount} was not accepted. Reason: ${esc(note!)}` } });
    await notifyAdmins({ title: `Deposit ${decision === "VERIFIED" ? "verified" : "rejected"}`, body: `${amount} from ${who ? personName(who) : "a customer"}.`, href: "/admin/transactions" });
    return json({ ok: true });
  })(req);
