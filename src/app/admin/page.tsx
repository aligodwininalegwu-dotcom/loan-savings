import Link from "next/link";
import { db } from "@/lib/db";
import { naira } from "@/lib/config";
import { ActionButton } from "@/components/ui";

export default async function Admin() {
  const [pendingSavings, pendingLoans, totals, userCount, loanTotals] = await Promise.all([
    db.savingsTransaction.findMany({ where: { status: "PENDING" }, include: { user: true }, orderBy: { createdAt: "asc" } }),
    db.loanApplication.findMany({ where: { status: "PENDING" }, include: { user: true, guarantors: true, facialVerifications: true }, orderBy: { createdAt: "asc" } }),
    db.savingsAccount.aggregate({ _sum: { balance: true } }),
    db.user.count({ where: { role: "USER", deletedAt: null } }),
    db.loanApplication.groupBy({ by: ["status"], _count: true, _sum: { amountRequested: true } }),
  ]);

  const toSend = await db.withdrawal.count({ where: { status: "PENDING" } });
  const [toPayOut, toVerify] = await Promise.all([
    db.loanApplication.count({ where: { status: "APPROVED", disbursedAt: null } }),
    db.repayment.count({ where: { status: "PENDING" } }),
  ]);

  return (
    <div className="space-y-6">
      {toSend > 0 && (
        <Link href="/admin/withdrawals" className="card block font-semibold">
          {toSend} withdrawal{toSend === 1 ? "" : "s"} waiting to be sent. Open withdrawals
        </Link>
      )}
      {(toPayOut > 0 || toVerify > 0) && (
        <Link href="/admin/loans" className="card block font-semibold">
          {toVerify} repayment{toVerify === 1 ? "" : "s"} to verify and {toPayOut} approved loan{toPayOut === 1 ? "" : "s"} waiting for payout. Open loans
        </Link>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card"><p className="text-sm text-slate-500">Total verified savings</p><p className="text-2xl font-bold">{naira(totals._sum.balance?.toString() ?? 0)}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Customers</p><p className="text-2xl font-bold">{userCount}</p></div>
        <div className="card">
          <p className="text-sm text-slate-500">Loans by status</p>
          <ul className="text-sm">{loanTotals.map((l) => <li key={l.status}>{l.status}: {l._count} ({naira(l._sum.amountRequested?.toString() ?? 0)})</li>)}{loanTotals.length === 0 && <li>None yet</li>}</ul>
        </div>
      </div>

      <section className="card">
        <h2 className="mb-3 font-bold">Savings deposits to verify ({pendingSavings.length})</h2>
        {pendingSavings.length === 0 && <p className="text-sm text-slate-500">Nothing waiting.</p>}
        <ul className="divide-y">
          {pendingSavings.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <div className="min-w-48 flex-1">
                <p className="font-semibold">{naira(t.amount.toString())} <span className="font-normal text-slate-500">from {t.user.firstName} {t.user.lastName}</span></p>
                <p className="text-xs text-slate-500">{t.createdAt.toLocaleString("en-NG")}{t.reference ? ` · ref ${t.reference}` : ""}</p>
              </div>
              <a href={`/api/files/${t.receiptUrl}`} target="_blank" rel="noreferrer" className="btn-ghost">View receipt</a>
              <ActionButton url={`/api/admin/savings/${t.id}`} body={{ decision: "VERIFIED" }} className="btn" confirm={`Confirm ${naira(t.amount.toString())} reached the company account?`}>Verify</ActionButton>
              <ActionButton url={`/api/admin/savings/${t.id}`} body={{ decision: "REJECTED" }} className="btn-danger" promptNote="Reason for rejecting?">Reject</ActionButton>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="mb-3 font-bold">Loan applications ({pendingLoans.length})</h2>
        {pendingLoans.length === 0 && <p className="text-sm text-slate-500">Nothing waiting.</p>}
        <div className="space-y-4">
          {pendingLoans.map((l) => {
            const fv = l.facialVerifications[0];
            return (
              <div key={l.id} className="rounded-lg border p-4 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold">{naira(l.amountRequested.toString())} <span className="text-base font-normal text-slate-500">· {l.user.firstName} {l.user.lastName}</span></p>
                    <p>{l.purpose}</p>
                    <p className="text-xs text-slate-500">{l.occupation}, income {naira(l.monthlyIncome.toString())}/mo · {l.address} · {l.user.phone}</p>
                  </div>
                  {fv && (
                    <div className="flex items-center gap-2">
                      <a href={`/api/files/${fv.passportImageUrl}`} target="_blank" rel="noreferrer" className="btn-ghost">Passport</a>
                      <a href={`/api/files/${fv.selfieImageUrl}`} target="_blank" rel="noreferrer" className="btn-ghost">Selfie</a>
                      {fv.provider === "mock" ? (
                        <span className="text-xs font-semibold text-coral-400">Faces NOT checked. Compare them yourself.</span>
                      ) : fv.provider === "local" ? (
                        <span className="text-xs">Auto match passed (distance {(1 - fv.matchScore / 100).toFixed(2)}, lower is closer). Still compare.</span>
                      ) : (
                        <span className="text-xs">Match {fv.matchScore.toFixed(1)}% ({fv.provider})</span>
                      )}
                    </div>
                  )}
                </div>
                <div className="mt-3">
                  <p className="font-medium">Guarantors</p>
                  <ul className="list-disc pl-5">{l.guarantors.map((g) => <li key={g.id}>{g.fullName} ({g.relationship}) · {g.phone}{g.email ? ` · ${g.email}` : ""} · {g.address}</li>)}</ul>
                </div>
                <div className="mt-3 flex gap-2">
                  <ActionButton url={`/api/admin/loans/${l.id}`} body={{ decision: "APPROVED" }} className="btn" confirm="Approve this loan?">Approve</ActionButton>
                  <ActionButton url={`/api/admin/loans/${l.id}`} body={{ decision: "REJECTED" }} className="btn-danger" promptNote="Reason for rejecting?">Reject</ActionButton>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
