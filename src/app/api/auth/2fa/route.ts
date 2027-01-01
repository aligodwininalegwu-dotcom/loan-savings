import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { decrypt, sha256 } from "@/lib/crypto";
import { fail, handler, json, limited } from "@/lib/http";
import { getSession } from "@/lib/session";
import { verifyTotp } from "@/lib/totp";

const schema = z.object({ code: z.string().trim().min(6).max(12) });

// Login step 2: finish a half-open session with a TOTP code or a one-time backup code.
export const POST = handler(async (req) => {
  const s = await getSession();
  if (!s) return fail("Not signed in", 401);
  const rl = await limited(req, "2fa-login", 5, 15 * 60_000, s.userId);
  if (rl) return rl;
  const { code } = schema.parse(await req.json());
  const u = s.user;
  if (!u.twoFactorEnabled || !u.twoFactorSecret) return fail("2FA not enabled", 400);

  let ok = verifyTotp(decrypt(u.twoFactorSecret), code);
  if (!ok) {
    const h = sha256(code.toLowerCase());
    if (u.backupCodeHashes.includes(h)) {
      ok = true;
      await db.user.update({ where: { id: u.id }, data: { backupCodeHashes: u.backupCodeHashes.filter((x) => x !== h) } });
      await audit(req, u.id, "2fa.backup_code_used", "User", u.id);
    }
  }
  if (!ok) {
    await audit(req, u.id, "2fa.failed", "User", u.id);
    return fail("Incorrect code", 401);
  }
  await db.session.update({ where: { id: s.id }, data: { twoFactorPassed: true } });
  return json({ ok: true, role: u.role });
});
