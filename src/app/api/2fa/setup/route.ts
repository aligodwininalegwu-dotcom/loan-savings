import { db } from "@/lib/db";
import { encrypt } from "@/lib/crypto";
import { fail, handler, json, limited } from "@/lib/http";
import { requireApiUser } from "@/lib/session";
import { newTotpSecret, totpQr } from "@/lib/totp";

// Step 1: create a pending secret + QR. 2FA is not active until /enable confirms a code.
export const POST = handler(async (req) => {
  const rl = await limited(req, "2fa-setup", 10, 60 * 60_000);
  if (rl) return rl;
  const user = await requireApiUser({ allowUnenrolledAdmin: true });
  if (user.twoFactorEnabled) return fail("2FA is already enabled", 409);
  const secret = newTotpSecret();
  await db.user.update({ where: { id: user.id }, data: { twoFactorSecret: encrypt(secret) } });
  const { qrDataUrl } = await totpQr(user.email, secret);
  return json({ qrDataUrl, manualKey: secret });
});
