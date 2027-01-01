import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { fail, handler, json, limited } from "@/lib/http";
import { validSignature } from "@/lib/reminders";

const schema = z.object({ u: z.string().min(1).max(40), s: z.string().min(20).max(100), stop: z.boolean() });

// Works without signing in: the signature in the email link proves it's that person's link.
export const POST = handler(async (req) => {
  const rl = await limited(req, "unsubscribe", 20, 15 * 60_000);
  if (rl) return rl;
  const d = schema.parse(await req.json());
  if (!validSignature(d.u, d.s)) return fail("This link is not valid", 403);
  const done = await db.user.updateMany({ where: { id: d.u }, data: { remindersOptOut: d.stop } });
  if (done.count !== 1) return fail("This link is not valid", 403);
  await audit(req, d.u, d.stop ? "reminders.stopped" : "reminders.restarted", "User", d.u);
  return json({ ok: true });
});
