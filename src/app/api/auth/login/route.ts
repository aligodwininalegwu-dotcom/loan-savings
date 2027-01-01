import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { config } from "@/lib/config";
import { clientInfo, fail, handler, json, limited } from "@/lib/http";
import { dummyVerify, verifyPassword } from "@/lib/password";
import { createSession } from "@/lib/session";
import { rateLimit } from "@/lib/ratelimit";
import { sendVerification } from "@/lib/verify-email";

const schema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(128) });
const GENERIC = "Invalid email or password";

export const POST = handler(async (req) => {
  const rl = await limited(req, "login", 10, 15 * 60_000);
  if (rl) return rl;
  const { email, password } = schema.parse(await req.json());
  const c = clientInfo(req);

  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.deletedAt) {
    await dummyVerify(password);
    await audit(req, null, "auth.login_failed", "User", undefined, { reason: "unknown_email" });
    return fail(GENERIC, 401);
  }

  if (user.lockoutUntil && user.lockoutUntil > new Date()) {
    await audit(req, user.id, "auth.login_blocked_locked", "User", user.id);
    return fail("Account temporarily locked. Try again later.", 423);
  }

  const ok = await verifyPassword(user.passwordHash, password);
  if (!ok) {
    const attempts = user.failedLoginAttempts + 1;
    const lock = attempts >= config.lockout.maxAttempts;
    await db.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: lock ? 0 : attempts,
        lockoutUntil: lock ? new Date(Date.now() + config.lockout.minutes * 60_000) : null,
      },
    });
    await audit(req, user.id, lock ? "auth.account_locked" : "auth.login_failed", "User", user.id);
    return fail(GENERIC, 401);
  }

  if (!user.isActive) return fail("This account has been deactivated. Contact support.", 403);

  await db.user.update({ where: { id: user.id }, data: { failedLoginAttempts: 0, lockoutUntil: null } });

  // Only reached with the right password, so this tells a stranger nothing about who has an account.
  if (user.role === "USER" && !user.isEmailVerified) {
    const send = (await rateLimit(`verify-send:${user.id}`, 3, 60 * 60_000)).ok;
    if (send) await sendVerification(user.id, user.email);
    return fail(send ? "Please confirm your email first. We have just sent you a new link; check your spam folder too." : "Please confirm your email first, using the link we sent you.", 403);
  }
  await createSession(user.id, !user.twoFactorEnabled, c.ip, c.userAgent);
  await audit(req, user.id, "auth.login", "User", user.id);
  return json({ ok: true, twoFactorRequired: user.twoFactorEnabled, role: user.role });
});
