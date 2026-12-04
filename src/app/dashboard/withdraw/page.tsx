import { db } from "@/lib/db";
import { config, naira } from "@/lib/config";
import { requireUser } from "@/lib/session";
import { fromKobo } from "@/lib/repayment";
import { savingsPosition } from "@/lib/savings";
import { StatusBadge } from "@/components/Shell";
import { ActionButton } from "@/components/ui";
import { WithdrawForm } from "@/components/WithdrawForms";
import { day } from "@/components/Schedule";

export default async function Withdraw() {
  const u = await requireUser();
  const [p, list] = await Promise.all([
    savingsPosition(u.id),
    db.withdrawal.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Withdraw savings</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card"><p className="text-sm text-slate-500">Verified savings</p><p className="text-2xl font-bold">{naira(fromKobo(p.balance))}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Waiting to be sent</p><p className="text-2xl font-bold">{naira(fromKobo(p.held))}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Available to withdraw</p><p className="text-2xl font-bold text-brand-500">{naira(fromKobo(p.available))}</p></div>
      </div>
      {p.hasOpenLoan && (
        <p className="card text-sm">While you have a loan application or loan open, {naira(config.minSavingsForLoan)} of your savings stays in your account. It is released when the loan is fully repaid.</p>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="card">
          <h2 className="mb-3 font-bold">New request</h2>
          {p.available >= 10000 ? <WithdrawForm available={fromKobo(p.available)} /> : <p className="text-sm text-slate-500">There is nothing available to withdraw right now.</p>}
        </div>
        <div className="card">
          <h2 className="mb-3 font-bold">Your requests</h2>
          {list.length === 0 ? <p className="text-sm text-slate-500">None yet.</p> : (
            <ul className="divide-y text-sm">
              {list.map((w) => (
                <li key={w.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div>
                    <p className="font-medium">{naira(w.amount.toString())}</p>
                    <p className="text-xs text-slate-500">{day(w.createdAt)} · {w.bankName} ····{w.accountNumber.slice(-4)}{w.payoutReference ? ` · ref ${w.payoutReference}` : ""}{w.adminNote ? ` · ${w.adminNote}` : ""}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {w.status === "PENDING" && <ActionButton url={`/api/withdrawals/${w.id}/cancel`} confirm="Cancel this withdrawal request?">Cancel</ActionButton>}
                    <StatusBadge s={w.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
