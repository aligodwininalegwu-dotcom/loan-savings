import { db } from "@/lib/db";
import { getCompanyAccount } from "@/lib/company";
import { requireUser } from "@/lib/session";
import { CompanyAccountForm } from "@/components/CompanyAccountForm";
import { day } from "@/components/Schedule";

export default async function Company() {
  await requireUser({ admin: true });
  const [account, saved, pending] = await Promise.all([
    getCompanyAccount(),
    db.companyAccount.findUnique({ where: { id: "main" } }),
    db.savingsTransaction.count({ where: { status: "PENDING" } }),
  ]);
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-5">
        <div className="card">
          <h1 className="mb-3 text-lg font-bold">Customers currently pay into</h1>
          <p className="text-sm text-slate-600">{account.bankName}</p>
          <p className="text-sm text-slate-600">{account.accountName}</p>
          <p className="font-display text-3xl font-extrabold tracking-wider text-slate-900">{account.accountNumber}</p>
          <p className="mt-2 text-xs text-slate-500">{saved ? `Last changed ${day(saved.updatedAt)}` : "Set up by your developer. Saving below replaces it."}</p>
        </div>
        {pending > 0 && (
          <p className="card text-sm text-gold-400">{pending} deposit{pending === 1 ? " is" : "s are"} waiting to be verified. If you change the account, check whether {pending === 1 ? "it was" : "any were"} paid into the old one.</p>
        )}
      </div>
      <div className="card">
        <h2 className="mb-3 font-bold">Change the account</h2>
        <CompanyAccountForm />
      </div>
    </div>
  );
}
