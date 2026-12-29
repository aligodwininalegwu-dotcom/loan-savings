import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { fail, handler, json } from "@/lib/http";
import { naira } from "@/lib/config";
import { notifyAdmins, personName } from "@/lib/notify";
import { requireApiUser } from "@/lib/session";

export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handler(async (r) => {
    const route = await params;
    const user = await requireApiUser();
    const upd = await db.withdrawal.updateMany({ where: { id: route.id, userId: user.id, status: "PENDING" }, data: { status: "CANCELLED" } });
    if (upd.count !== 1) return fail("This request can no longer be cancelled", 409);
    await audit(r, user.id, "withdrawal.cancelled", "Withdrawal", route.id);
    const w = await db.withdrawal.findUnique({ where: { id: route.id }, select: { amount: true } });
    await notifyAdmins({ title: "Withdrawal cancelled", body: `${personName(user)} cancelled a request for ${naira(w?.amount.toString() ?? 0)}.`, href: "/admin/withdrawals" });
    return json({ ok: true });
  })(req);
