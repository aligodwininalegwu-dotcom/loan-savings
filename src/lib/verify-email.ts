import { db } from "./db";
import { config } from "./config";
import { randomToken, sha256 } from "./crypto";
import { sendMail } from "./mail";

const HOURS = 24;

/** Emails a fresh confirmation link. Only the newest link works. */
export async function sendVerification(userId: string, email: string) {
  const token = randomToken(32);
  await db.emailVerificationToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } });
  await db.emailVerificationToken.create({ data: { userId, tokenHash: sha256(token), expiresAt: new Date(Date.now() + HOURS * 3600_000) } });
  const link = `${config.appUrl}/verify-email?token=${token}`;
  await sendMail(email, "Confirm your Kratoss Vault email", `<p>Confirm this is your email address to start using your account. The link works for ${HOURS} hours.</p><p><a href="${link}">Confirm my email</a></p><p>${link}</p><p>If you didn't create an account, ignore this email.</p>`);
}
