import Link from "next/link";
import { db } from "@/lib/db";
import { config, naira } from "@/lib/config";
import { requireUser } from "@/lib/session";
import { fromKobo, summarise } from "@/lib/repayment";
import { StatusBadge } from "@/components/Shell";
import { RepayForm } from "@/components/RepaymentForms";
import { day, ProgressBar, ScheduleTable } from "@/components/Schedule";

export default async function Loans() {
  const u = await requireUser();
  const loans = await db.loanApplication.findMany({
    where: { userId: u.id },
    orderBy: { createdAt: "desc" },
    include: { installments: true, repayments: { orderBy: { createdAt: "desc" } } },
  });
  const running = loans.filter((l) => l.disbursedAt && !l.closedAt);
  const awaiting = loans.some((l) => l.status === "APPROVED" && !l.disbursedAt);
  const busy = awaiting || running.length > 0 || loans.some((l) => l.status === "PENDING");
  const c = config.company;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Your loans</h1>
        {!busy && <Link href="/dashboard/loans/apply" className="btn">Apply for a loan</Link>}
      </div>

      {awaiting && <p className="card">Your loan is approved. The repayment schedule will appear here once the money has been sent to you.</p>}

      {running.map((l) => {
        const s = summarise(l);
        const room = s.outstanding - s.pending;
        const suggested = s.overdue || s.next?.owing || s.outstanding;
        return (
          <section key={l.id} className="space-y-5">
            <div className="card space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div><p className="text-sm text-slate-600">Left to repay</p><p className="font-display text-3xl font-extrabold text-slate-900">{naira(fromKobo(s.outstanding))}</p></div>
                <div><p className="text-sm text-slate-600">Next payment</p><p className="text-xl font-bold text-slate-900">{s.next ? naira(fromKobo(s.next.owing)) : "-"}</p><p className="text-xs text-slate-500">{s.next ? `due ${day(s.next.dueDate)}` : ""}</p></div>
                <div><p className="text-sm text-slate-600">Overdue</p><p className={`text-xl font-bold ${s.overdue ? "text-coral-400" : "text-slate-900"}`}>{naira(fromKobo(s.overdue))}</p></div>
              </div>
              <ProgressBar paid={s.paid} total={s.total} />
              <p className="text-xs text-slate-500">
                Borrowed {naira(l.amountRequested.toString())} on {day(l.disbursedAt!)} at {Number(l.interestPercent)}% interest. Total {naira(fromKobo(s.total))}, paid {naira(fromKobo(s.paid))}
                {s.pending ? `, ${naira(fromKobo(s.pending))} awaiting verification` : ""}.
              </p>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="card">
                <h2 className="mb-2 font-bold">Pay into</h2>
                <p className="text-sm">{c.bankName} · {c.accountName}</p>
                <p className="mb-4 text-lg font-bold text-slate-900">{c.accountNumber}</p>
                {room > 0 ? <RepayForm loanId={l.id} max={fromKobo(room)} suggested={fromKobo(suggested)} /> : <p className="text-sm text-slate-600">Your submitted payments cover the rest of this loan. They are waiting to be verified.</p>}
              </div>
              <div className="card"><h2 className="mb-3 font-bold">Schedule</h2><ScheduleTable rows={s.rows} /></div>
            </div>
            {l.repayments.length > 0 && (
              <div className="card">
                <h2 className="mb-2 font-bold">Your payments</h2>
                <ul className="divide-y text-sm">
                  {l.repayments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                      <div><p className="font-medium">{naira(p.amount.toString())}</p><p className="text-xs text-slate-500">{day(p.createdAt)}{p.adminNote ? ` · ${p.adminNote}` : ""}</p></div>
                      <StatusBadge s={p.status} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        );
      })}

      <div className="card">
        <h2 className="mb-2 font-bold">Applications</h2>
        {loans.length === 0 ? <p className="text-sm text-slate-500">No applications yet.</p> : (
          <ul className="divide-y text-sm">
            {loans.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-2 py-2">
                <div><p className="font-medium">{naira(l.amountRequested.toString())}</p><p className="text-xs text-slate-500">{day(l.createdAt)} · {l.purpose.slice(0, 60)}{l.adminNote ? ` · ${l.adminNote}` : ""}{l.closedAt ? ` · fully repaid ${day(l.closedAt)}` : ""}</p></div>
                <StatusBadge s={l.closedAt ? "REPAID" : l.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
