import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { sha256 } from "@/lib/crypto";
import { fail, handler, json, limited } from "@/lib/http";
import { hashPassword, passwordSchema } from "@/lib/password";

const schema = z.object({ token: z.string().min(20).max(200), password: passwordSchema });

export const POST = handler(async (req) => {
  const rl = await limited(req, "reset", 10, 60 * 60_000);
  if (rl) return rl;
  const { token, password } = schema.parse(await req.json());
  const tokenHash = sha256(token);
  const passwordHash = await hashPassword(password);

  // Atomically consume the token (single-use even under concurrent requests).
  const result = await db.$transaction(async (tx) => {
    const consumed = await tx.passwordResetToken.updateMany({
      where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
      data: { usedAt: new Date() },
    });
    if (consumed.count !== 1) return null;
    const t = await tx.passwordResetToken.findUniqueOrThrow({ where: { tokenHash } });
    await tx.user.update({ where: { id: t.userId }, data: { passwordHash, failedLoginAttempts: 0, lockoutUntil: null, isEmailVerified: true } });
    await tx.session.deleteMany({ where: { userId: t.userId } }); // sign out everywhere
    return t.userId;
  });

  if (!result) {
    await audit(req, null, "auth.reset_failed");
    return fail("This reset link is invalid or has expired", 400);
  }
  await audit(req, result, "auth.password_reset", "User", result);
  return json({ ok: true });
});
