import Link from "next/link";
import { db } from "@/lib/db";
import { config, naira } from "@/lib/config";
import { requireUser } from "@/lib/session";
import { LoanForm } from "@/components/LoanForm";

export default async function Apply() {
  const u = await requireUser();
  const acct = await db.savingsAccount.findUnique({ where: { userId: u.id } });
  const balance = Number(acct?.balance ?? 0);
  if (balance < config.minSavingsForLoan)
    return (
      <div className="card">
        <h1 className="mb-2 text-xl font-bold">Not eligible yet</h1>
        <p>You need at least {naira(config.minSavingsForLoan)} in verified savings. You have {naira(balance)}. <Link className="text-brand-700 underline" href="/dashboard/savings">Add savings</Link></p>
      </div>
    );
  if (await db.loanApplication.count({ where: { userId: u.id, status: "APPROVED", closedAt: null } }))
    return (
      <div className="card">
        <h1 className="mb-2 text-xl font-bold">You have a loan in progress</h1>
        <p>You can apply again once it&apos;s fully repaid. <Link className="text-brand-700 underline" href="/dashboard/loans">View your loan</Link></p>
      </div>
    );
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Loan application</h1>
      <LoanForm />
    </div>
  );
}
