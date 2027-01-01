import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { decrypt } from "@/lib/crypto";
import { fail, handler, json, limited } from "@/lib/http";
import { requireApiUser } from "@/lib/session";
import { newBackupCodes, verifyTotp } from "@/lib/totp";

const schema = z.object({ code: z.string().trim().length(6) });

// Step 2: confirm a code from the authenticator app, turn 2FA on, return backup codes ONCE.
export const POST = handler(async (req) => {
  const rl = await limited(req, "2fa-enable", 10, 15 * 60_000);
  if (rl) return rl;
  const user = await requireApiUser({ allowUnenrolledAdmin: true });
  const { code } = schema.parse(await req.json());
  if (user.twoFactorEnabled || !user.twoFactorSecret) return fail("Start setup first", 409);
  if (!verifyTotp(decrypt(user.twoFactorSecret), code)) return fail("That code is not correct", 400);

  const { plain, hashes } = newBackupCodes();
  await db.user.update({ where: { id: user.id }, data: { twoFactorEnabled: true, backupCodeHashes: hashes } });
  await audit(req, user.id, "2fa.enabled", "User", user.id);
  return json({ ok: true, backupCodes: plain });
});
