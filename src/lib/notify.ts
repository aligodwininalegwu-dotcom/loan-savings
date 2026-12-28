import { db } from "./db";
import { sendMail } from "./mail";
import { esc } from "./mail-text";

/**
 * Notifications appear in the bell inside the app and, where `email` is given, also go to the person's inbox.
 * They must never break the action that caused them, so every failure is swallowed (and logged).
 */
export type Notice = {
  title: string;
  body: string;
  href?: string;
  /** Send an email too. The greeting and closing are added for you. */
  email?: { subject: string; text: string };
};

const wrap = (name: string, text: string) => `<p>Hello ${esc(name)},</p><p>${text}</p><p>Kratoss Vault</p>`;

async function deliver(user: { id: string; email: string; firstName: string }, n: Notice) {
  await db.notification.create({ data: { userId: user.id, title: n.title, body: n.body, href: n.href ?? null } });
  if (n.email) await sendMail(user.email, `Kratoss Vault: ${n.email.subject}`, wrap(user.firstName, n.email.text));
}

export async function notifyUser(userId: string, n: Notice) {
  try {
    const user = await db.user.findUnique({ where: { id: userId }, select: { id: true, email: true, firstName: true, isActive: true } });
    if (user?.isActive) await deliver(user, n);
  } catch (e) {
    console.error("[notify] user notice failed:", (e as Error).message);
  }
}

/** Every active admin. Customers never receive these. */
export async function notifyAdmins(n: Notice) {
  try {
    const admins = await db.user.findMany({ where: { role: "ADMIN", isActive: true, deletedAt: null }, select: { id: true, email: true, firstName: true } });
    await Promise.allSettled(admins.map((a) => deliver(a, n)));
  } catch (e) {
    console.error("[notify] admin notice failed:", (e as Error).message);
  }
}

export const personName = (u: { firstName: string; lastName: string }) => `${u.firstName} ${u.lastName}`;
