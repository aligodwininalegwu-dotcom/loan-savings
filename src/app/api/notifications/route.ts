import { z } from "zod";
import { db } from "@/lib/db";
import { handler, json } from "@/lib/http";
import { requireApiUser } from "@/lib/session";

// Everyone sees only their own notifications: the query is always filtered by the signed-in user.
export const GET = handler(async () => {
  const user = await requireApiUser();
  const [unread, items] = await Promise.all([
    db.notification.count({ where: { userId: user.id, readAt: null } }),
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, title: true, body: true, href: true, readAt: true, createdAt: true } }),
  ]);
  return json({ unread, items });
});

const schema = z.union([z.object({ all: z.literal(true) }), z.object({ id: z.string().min(1).max(40) })]);

export const POST = handler(async (req) => {
  const user = await requireApiUser();
  const b = schema.parse(await req.json());
  await db.notification.updateMany({
    where: { userId: user.id, readAt: null, ...("id" in b ? { id: b.id } : {}) },
    data: { readAt: new Date() },
  });
  return json({ ok: true });
});
