import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { config } from "@/lib/config";
import { randomToken, sha256 } from "@/lib/crypto";
import { handler, json, limited } from "@/lib/http";
import { sendMail } from "@/lib/mail";
import { rateLimit } from "@/lib/ratelimit";

const schema = z.object({ email: z.string().trim().toLowerCase().email() });

export const POST = handler(async (req) => {
  const rl = await limited(req, "forgot", 5, 60 * 60_000);
  if (rl) return rl;
  const { email } = schema.parse(await req.json());

  const user = await db.user.findUnique({ where: { email } });
  if (user && user.isActive && !user.deletedAt) {
    if (!(await rateLimit(`forgot-send:${user.id}`, 3, 60 * 60_000)).ok) return json({ ok: true });
    const token = randomToken(32);
    await db.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: new Date() } }); // one live token
    await db.passwordResetToken.create({
      data: { userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + config.resetTokenMinutes * 60_000) },
    });
    const link = `${config.appUrl}/reset-password?token=${token}`;
    await sendMail(email, "Reset your Kratoss Vault password", `<p>Use this link within ${config.resetTokenMinutes} minutes:</p><p><a href="${link}">${link}</a></p><p>If you didn't ask for this, ignore this email.</p>`);
    await audit(req, user.id, "auth.reset_requested", "User", user.id);
  } else {
    await audit(req, null, "auth.reset_requested_unknown", undefined, undefined, { email });
  }
  // Same answer either way: don't reveal which emails exist.
  return json({ ok: true });
});
