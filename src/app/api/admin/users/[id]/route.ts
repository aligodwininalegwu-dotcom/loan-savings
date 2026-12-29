import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { fail, handler, json } from "@/lib/http";
import { requireApiUser } from "@/lib/session";

const schema = z.object({ isActive: z.boolean() });

export const PATCH = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handler(async (r) => {
    const route = await params;
    const admin = await requireApiUser({ admin: true });
    const { isActive } = schema.parse(await r.json());
    if (route.id === admin.id) return fail("You can't change your own status", 409);
    const u = await db.user.update({ where: { id: route.id }, data: { isActive } });
    if (!isActive) await db.session.deleteMany({ where: { userId: u.id } });
    await audit(r, admin.id, isActive ? "user.activated" : "user.deactivated", "User", u.id);
    return json({ ok: true });
  })(req);
