import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { fail, handler, json } from "@/lib/http";
import { requireApiUser } from "@/lib/session";

export const POST = (req: Request, { params }: { params: { id: string } }) =>
  handler(async (r) => {
    const user = await requireApiUser();
    const upd = await db.withdrawal.updateMany({ where: { id: params.id, userId: user.id, status: "PENDING" }, data: { status: "CANCELLED" } });
    if (upd.count !== 1) return fail("This request can no longer be cancelled", 409);
    await audit(r, user.id, "withdrawal.cancelled", "Withdrawal", params.id);
    return json({ ok: true });
  })(req);
