import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { fail, handler, json, limited } from "@/lib/http";
import { sendMail } from "@/lib/mail";
import { esc } from "@/lib/mail-text";
import { hashPassword, passwordSchema, verifyPassword } from "@/lib/password";
import { getSession, requireApiUser, revokeAllSessions } from "@/lib/session";

const schema = z.object({ current: z.string().min(1, "Enter your current password").max(128), password: passwordSchema });

export const POST = handler(async (req) => {
  const user = await requireApiUser();
  const rl = await limited(req, "change-password", 5, 15 * 60_000, user.id);
  if (rl) return rl;
  const { current, password } = schema.parse(await req.json());

  if (!(await verifyPassword(user.passwordHash, current))) {
    await audit(req, user.id, "auth.password_change_failed", "User", user.id);
    return fail("Your current password is not correct", 403);
  }
  if (current === password) return fail("Choose a password you aren't already using", 422);

  const session = (await getSession())!;
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password) } });
  await revokeAllSessions(user.id, session.tokenHash); // signs out every other device, keeps this one
  await db.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } });
  await audit(req, user.id, "auth.password_changed", "User", user.id);
  await sendMail(user.email, "Kratoss Vault: your password was changed", `<p>Hello ${esc(user.firstName)},</p><p>The password on your account was just changed. If this wasn't you, use “Forgot password” on the sign-in page at once and contact us.</p>`);
  return json({ ok: true });
});
