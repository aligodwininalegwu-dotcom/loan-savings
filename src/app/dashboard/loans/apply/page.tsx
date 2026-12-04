import Link from "next/link";
import { db } from "@/lib/db";
import { config, naira } from "@/lib/config";
import { requireUser } from "@/lib/session";
import { fromKobo } from "@/lib/repayment";
import { savingsPosition } from "@/lib/savings";
import { LoanForm } from "@/components/LoanForm";

export default async function Apply() {
  const u = await requireUser();
  const p = await savingsPosition(u.id);
  const balance = fromKobo(p.balance - p.held); // money already asked back doesn't count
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
