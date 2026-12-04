import { db } from "@/lib/db";
import { naira } from "@/lib/config";
import { requireUser } from "@/lib/session";
import { fromKobo, lagosDay, summarise } from "@/lib/repayment";
import { ActionButton } from "@/components/ui";
import { PayoutForm, RecordPaymentForm } from "@/components/RepaymentForms";
import { PaymentList } from "@/components/PaymentList";
import { day, ProgressBar, ScheduleTable } from "@/components/Schedule";

export default async function AdminLoans() {
  await requireUser({ admin: true });
  const [awaiting, payments, running, repaid] = await Promise.all([
    db.loanApplication.findMany({ where: { status: "APPROVED", disbursedAt: null }, include: { user: true }, orderBy: { reviewedAt: "asc" } }),
    db.repayment.findMany({ where: { status: "PENDING" }, include: { user: true }, orderBy: { createdAt: "asc" } }),
    db.loanApplication.findMany({ where: { disbursedAt: { not: null }, closedAt: null }, include: { user: true, installments: true, repayments: true }, orderBy: { disbursedAt: "asc" } }),
    db.loanApplication.findMany({ where: { closedAt: { not: null } }, include: { user: true, repayments: true }, orderBy: { closedAt: "desc" }, take: 50 }),
  ]);
  const books = running.map((l) => ({ l, s: summarise(l) })).sort((a, b) => b.s.overdue - a.s.overdue);
  const outstanding = books.reduce((t, b) => t + b.s.outstanding, 0);
  const overdue = books.reduce((t, b) => t + b.s.overdue, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card"><p className="text-sm text-slate-500">Owed to you</p><p className="text-2xl font-bold">{naira(fromKobo(outstanding))}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Overdue</p><p className={`text-2xl font-bold ${overdue ? "text-coral-400" : ""}`}>{naira(fromKobo(overdue))}</p></div>
        <div className="card"><p className="text-sm text-slate-500">Running loans</p><p className="text-2xl font-bold">{books.length}</p></div>
      </div>

      <section className="card">
        <h2 className="mb-3 font-bold">Repayments to verify ({payments.length})</h2>
        {payments.length === 0 && <p className="text-sm text-slate-500">Nothing waiting.</p>}
        <ul className="divide-y">
          {payments.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <div className="min-w-48 flex-1">
                <p className="font-semibold">{naira(p.amount.toString())} <span className="font-normal text-slate-500">from {p.user.firstName} {p.user.lastName}</span></p>
                <p className="text-xs text-slate-500">{day(p.createdAt)}{p.reference ? ` · ref ${p.reference}` : ""}</p>
              </div>
              <a href={`/api/files/${p.receiptUrl}`} target="_blank" rel="noreferrer" className="btn-ghost">View receipt</a>
              <ActionButton url={`/api/admin/repayments/${p.id}`} body={{ decision: "VERIFIED" }} className="btn" confirm={`Confirm ${naira(p.amount.toString())} reached the company account?`}>Verify</ActionButton>
              <ActionButton url={`/api/admin/repayments/${p.id}`} body={{ decision: "REJECTED" }} className="btn-danger" promptNote="Reason for rejecting?">Reject</ActionButton>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2 className="mb-1 font-bold">Approved, waiting for payout ({awaiting.length})</h2>
        <p className="mb-3 text-xs text-slate-500">Send the money from your bank first, then record it here. This app does not move money.</p>
        {awaiting.length === 0 && <p className="text-sm text-slate-500">Nothing waiting.</p>}
        <div className="space-y-4">
          {awaiting.map((l) => (
            <div key={l.id} className="rounded-xl border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-semibold">{naira(l.amountRequested.toString())} <span className="font-normal text-slate-500">to {l.user.firstName} {l.user.lastName} · {l.user.phone}</span></p>
                <ActionButton url={`/api/admin/loans/${l.id}/payout`} body={{ action: "cancel" }} className="btn-ghost" promptNote="Reason for cancelling this approval?">Cancel approval</ActionButton>
              </div>
              <PayoutForm loanId={l.id} principal={Number(l.amountRequested)} today={lagosDay()} />
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 className="mb-3 font-bold">Running loans</h2>
        {books.length === 0 && <p className="text-sm text-slate-500">No loans are being repaid.</p>}
        <div className="space-y-3">
          {books.map(({ l, s }) => (
            <details key={l.id} className="rounded-xl border p-4">
              <summary className="cursor-pointer text-sm">
                <span className="font-semibold">{l.user.firstName} {l.user.lastName}</span> owes {naira(fromKobo(s.outstanding))} of {naira(fromKobo(s.total))}
                {s.overdue > 0 && <span className="ml-2 font-bold text-coral-400">{naira(fromKobo(s.overdue))} overdue</span>}
              </summary>
              <div className="mt-3 space-y-3">
                <ProgressBar paid={s.paid} total={s.total} />
                <p className="text-xs text-slate-500">{l.user.phone} · lent {naira(l.amountRequested.toString())} on {day(l.disbursedAt!)} at {Number(l.interestPercent)}%{l.payoutReference ? ` · ref ${l.payoutReference}` : ""}</p>
                <ScheduleTable rows={s.rows} />
                <RecordPaymentForm
                  loanId={l.id}
                  name={`${l.user.firstName} ${l.user.lastName}`}
                  owed={fromKobo(s.outstanding)}
                  pending={fromKobo(s.pending)}
                  today={lagosDay()}
                  earliest={lagosDay(l.disbursedAt!)}
                />
                {l.repayments.length > 0 && <div><h3 className="mb-1 font-bold">Payments</h3><PaymentList payments={l.repayments} admin /></div>}
              </div>
            </details>
          ))}
        </div>
      </section>

      {repaid.length > 0 && (
        <section className="card">
          <h2 className="mb-2 font-bold">Fully repaid</h2>
          <div className="space-y-2">
            {repaid.map((l) => (
              <details key={l.id} className="rounded-xl border p-3 text-sm">
                <summary className="cursor-pointer">{l.user.firstName} {l.user.lastName} · {naira(l.totalRepayable?.toString() ?? 0)} · closed {day(l.closedAt!)}</summary>
                <div className="mt-2"><PaymentList payments={l.repayments} admin /></div>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
