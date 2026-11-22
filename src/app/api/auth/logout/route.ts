import { audit } from "@/lib/audit";
import { handler, json } from "@/lib/http";
import { destroySession, getSession } from "@/lib/session";

export const POST = handler(async (req) => {
  const s = await getSession();
  await destroySession();
  if (s) await audit(req, s.userId, "auth.logout", "User", s.userId);
  return json({ ok: true });
});
