import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { fail, handler, json } from "@/lib/http";
import { requireApiUser } from "@/lib/session";

const schema = z.object({ decision: z.enum(["APPROVED", "REJECTED"]), note: z.string().trim().max(500).optional() });

export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handler(async (r) => {
    const route = await params;
    const admin = await requireApiUser({ admin: true });
    const { decision, note } = schema.parse(await r.json());
    if (decision === "REJECTED" && !note) return fail("Give a reason for rejecting", 422);
    const upd = await db.loanApplication.updateMany({
      where: { id: route.id, status: "PENDING" },
      data: { status: decision, adminNote: note, reviewedBy: admin.id, reviewedAt: new Date() },
    });
    if (upd.count !== 1) return fail("Already reviewed or not found", 409);
    await audit(r, admin.id, `loan.${decision.toLowerCase()}`, "LoanApplication", route.id);
    return json({ ok: true });
  })(req);
