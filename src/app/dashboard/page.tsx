import Link from "next/link";
import { db } from "@/lib/db";
import { config, naira } from "@/lib/config";
import { requireUser } from "@/lib/session";

export default async function Dashboard() {
  const u = await requireUser();
  const [acct, txs, loans] = await Promise.all([
    db.savingsAccount.findUnique({ where: { userId: u.id } }),
    db.savingsTransaction.count({ where: { userId: u.id, status: "PENDING" } }),
    db.loanApplication.count({ where: { userId: u.id, status: "PENDING" } }),
  ]);
  const balance = Number(acct?.balance ?? 0);
  const eligible = balance >= config.minSavingsForLoan;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Hello, {u.firstName}</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card"><p className="text-sm text-slate-500">Verified savings</p><p className="text-2xl font-bold">{naira(balance)}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Deposits awaiting review</p><p className="text-2xl font-bold">{txs}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Loans awaiting review</p><p className="text-2xl font-bold">{loans}</p></div>
      </div>
      <div className="card">
        {eligible ? (
          <p>You qualify for a loan. <Link href="/dashboard/loans/apply" className="font-semibold text-brand-700 underline">Apply now</Link></p>
        ) : (
          <p>Save {naira(config.minSavingsForLoan - balance)} more (verified) to unlock loans. <Link href="/dashboard/savings" className="font-semibold text-brand-700 underline">Add savings</Link></p>
        )}
      </div>
    </div>
  );
}
