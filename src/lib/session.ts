import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { config } from "./config";
import { randomToken, sha256 } from "./crypto";

const COOKIE = "ls_session";

export async function createSession(userId: string, twoFactorPassed: boolean, ip?: string, userAgent?: string) {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + config.sessionDays * 86400_000);
  await db.session.create({ data: { userId, tokenHash: sha256(token), twoFactorPassed, ipAddress: ip, userAgent, expiresAt } });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(COOKIE);
}

export async function getSession() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const s = await db.session.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } });
  if (!s || s.expiresAt < new Date() || !s.user.isActive || s.user.deletedAt) return null;
  return s;
}

/** For pages: redirects instead of throwing. Admins must have completed 2FA. */
export async function requireUser(opts: { admin?: boolean } = {}) {
  const s = await getSession();
  if (!s) redirect("/login");
  const u = s.user;
  if (u.twoFactorEnabled && !s.twoFactorPassed) redirect("/login/2fa");
  if (u.role === "ADMIN" && !u.twoFactorEnabled) redirect("/account/security");
  if (opts.admin && u.role !== "ADMIN") redirect("/dashboard");
  return u;
}

/** For API routes: throws a Response that `handler` returns as-is. */
export async function requireApiUser(opts: { admin?: boolean; allowUnenrolledAdmin?: boolean } = {}) {
  const s = await getSession();
  const deny = (m: string, st: number) => {
    throw new Response(JSON.stringify({ error: m }), { status: st, headers: { "content-type": "application/json" } });
  };
  if (!s) return deny("Not signed in", 401);
  const u = s.user;
  if (u.twoFactorEnabled && !s.twoFactorPassed) return deny("2FA required", 401);
  if (u.role === "ADMIN" && !u.twoFactorEnabled && !opts.allowUnenrolledAdmin) return deny("Admins must enable 2FA first", 403);
  if (opts.admin && u.role !== "ADMIN") return deny("Forbidden", 403);
  return u;
}

export async function revokeAllSessions(userId: string, exceptTokenHash?: string) {
  await db.session.deleteMany({ where: { userId, ...(exceptTokenHash ? { NOT: { tokenHash: exceptTokenHash } } : {}) } });
}
