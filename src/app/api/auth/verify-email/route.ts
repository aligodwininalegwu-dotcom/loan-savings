import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { sha256 } from "@/lib/crypto";
import { fail, handler, json, limited } from "@/lib/http";

const schema = z.object({ token: z.string().min(20).max(200) });

// A POST from a button, so mail scanners that merely open the link don't use it up.
export const POST = handler(async (req) => {
  const rl = await limited(req, "verify-email", 20, 60 * 60_000);
  if (rl) return rl;
  const { token } = schema.parse(await req.json());
  const tokenHash = sha256(token);

  const userId = await db.$transaction(async (tx) => {
    const used = await tx.emailVerificationToken.updateMany({ where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } });
    if (used.count !== 1) return null;
    const t = await tx.emailVerificationToken.findUniqueOrThrow({ where: { tokenHash } });
    await tx.user.update({ where: { id: t.userId }, data: { isEmailVerified: true } });
    return t.userId;
  });

  if (!userId) return fail("This link is invalid or has expired. Sign in and we will send you a new one.", 400);
  await audit(req, userId, "auth.email_verified", "User", userId);
  return json({ ok: true });
});
