import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { getCompanyAccount } from "@/lib/company";
import { decrypt } from "@/lib/crypto";
import { fail, handler, json, limited } from "@/lib/http";
import { sendMail } from "@/lib/mail";
import { esc } from "@/lib/mail-text";
import { verifyPassword } from "@/lib/password";
import { requireApiUser } from "@/lib/session";
import { verifyTotp } from "@/lib/totp";

const schema = z
  .object({
    bankName: z.string().trim().min(2, "Enter the bank's name").max(80),
    accountName: z.string().trim().min(2, "Enter the account name").max(120),
    accountNumber: z.string().trim().regex(/^\d{10}$/, "The account number must be 10 digits"),
    confirmNumber: z.string().trim(),
    password: z.string().min(1, "Enter your password").max(128),
    code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app"),
  })
  .refine((d) => d.accountNumber === d.confirmNumber, { message: "The two account numbers don't match" });

// Changes where every customer is told to send money, so it needs an admin session AND password AND a fresh 2FA code.
export const POST = handler(async (req) => {
  const admin = await requireApiUser({ admin: true });
  const rl = await limited(req, "company-account", 5, 15 * 60_000, admin.id);
  if (rl) return rl;
  const d = schema.parse(await req.json());

  const passwordOk = await verifyPassword(admin.passwordHash, d.password);
  const codeOk = !!admin.twoFactorSecret && verifyTotp(decrypt(admin.twoFactorSecret), d.code);
  if (!passwordOk || !codeOk) {
    await audit(req, admin.id, "company_account.change_refused", "CompanyAccount", "main");
    return fail("Your password or authenticator code is not correct", 403);
  }

  const before = await getCompanyAccount();
  const next = { bankName: d.bankName, accountName: d.accountName, accountNumber: d.accountNumber };
  await db.companyAccount.upsert({ where: { id: "main" }, update: { ...next, updatedBy: admin.id }, create: { id: "main", ...next, updatedBy: admin.id } });
  await audit(req, admin.id, "company_account.changed", "CompanyAccount", "main", { from: before, to: next });

  const admins = await db.user.findMany({ where: { role: "ADMIN", isActive: true }, select: { email: true } });
  for (const a of admins) {
    await sendMail(
      a.email,
      "Kratoss Vault: the company bank account was changed",
      `<p>Customers are now told to pay into ${esc(next.bankName)}, ${esc(next.accountName)}, account ending ${next.accountNumber.slice(-4)}.</p><p>If you did not make this change, change your password at once and contact your developer.</p>`,
    );
  }
  return json({ ok: true });
});
