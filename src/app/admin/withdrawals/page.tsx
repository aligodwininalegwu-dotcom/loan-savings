import { db } from "@/lib/db";
import { naira } from "@/lib/config";
import { requireUser } from "@/lib/session";
import { StatusBadge } from "@/components/Shell";
import { ActionButton } from "@/components/ui";
import { MarkPaid } from "@/components/WithdrawForms";
import { day } from "@/components/Schedule";

export default async function Withdrawals() {
  await requireUser({ admin: true });
  const include = { user: { include: { savingsAccount: true } } } as const;
  const [waiting, history] = await Promise.all([
    db.withdrawal.findMany({ where: { status: "PENDING" }, include, orderBy: { createdAt: "asc" } }),
    db.withdrawal.findMany({ where: { status: { not: "PENDING" } }, include, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  const total = waiting.reduce((t, w) => t + Number(w.amount), 0);

  return (
    <div className="space-y-6">
      <section className="card">
        <h2 className="mb-1 font-bold">Withdrawals to send ({waiting.length}, {naira(total)})</h2>
        <p className="mb-3 text-xs text-slate-500">Send the money from your bank first, then press “Mark as sent”. This app does not move money.</p>
        {waiting.length === 0 && <p className="text-sm text-slate-500">Nothing waiting.</p>}
        <ul className="divide-y">
          {waiting.map((w) => {
            const name = `${w.user.firstName} ${w.user.lastName}`;
            return (
              <li key={w.id} className="flex flex-wrap items-center gap-3 py-4 text-sm">
                <div className="min-w-64 flex-1">
                  <p className="text-lg font-semibold">{naira(w.amount.toString())}</p>
                  <p>Pay to: <b>{w.bankName}</b> · <b className="font-mono">{w.accountNumber}</b> · <b>{w.accountName}</b></p>
                  <p className="text-xs text-slate-500">
                    Requested by {name} ({w.user.phone}) on {day(w.createdAt)} · savings {naira(w.user.savingsAccount?.balance.toString() ?? 0)}
                  </p>
                  <p className="text-xs text-gold-400">Check the account name belongs to this customer. If unsure, call them before sending.</p>
                </div>
                <MarkPaid id={w.id} amount={Number(w.amount)} to={`${w.accountName}, ${w.bankName} ${w.accountNumber}`} />
                <ActionButton url={`/api/admin/withdrawals/${w.id}`} body={{ decision: "REJECTED" }} className="btn-danger" promptNote="Reason for rejecting?">Reject</ActionButton>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card">
        <h2 className="mb-2 font-bold">History</h2>
        {history.length === 0 && <p className="text-sm text-slate-500">Nothing yet.</p>}
        <ul className="divide-y text-sm">
          {history.map((w) => (
            <li key={w.id} className="flex items-center justify-between gap-3 py-2">
              <span>
                {naira(w.amount.toString())} · {w.user.firstName} {w.user.lastName}
                <br />
                <span className="text-xs text-slate-500">{day(w.createdAt)} · {w.bankName} {w.accountNumber}{w.payoutReference ? ` · ref ${w.payoutReference}` : ""}{w.adminNote ? ` · ${w.adminNote}` : ""}</span>
              </span>
              <StatusBadge s={w.status} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
