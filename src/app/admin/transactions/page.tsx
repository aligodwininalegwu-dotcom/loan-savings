import { db } from "@/lib/db";
import { naira } from "@/lib/config";
import { StatusBadge } from "@/components/Shell";

export default async function History() {
  const [txs, loans] = await Promise.all([
    db.savingsTransaction.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 100 }),
    db.loanApplication.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="card"><h2 className="mb-3 font-bold">Savings transactions</h2>
        <ul className="divide-y text-sm">{txs.map((t) => <li key={t.id} className="flex items-center justify-between py-2"><span>{naira(t.amount.toString())} · {t.user.firstName} {t.user.lastName}<br /><span className="text-xs text-slate-500">{t.createdAt.toLocaleString("en-NG")}{t.adminNote ? ` · ${t.adminNote}` : ""}</span></span><StatusBadge s={t.status} /></li>)}</ul></div>
      <div className="card"><h2 className="mb-3 font-bold">Loan history</h2>
        <ul className="divide-y text-sm">{loans.map((l) => <li key={l.id} className="flex items-center justify-between py-2"><span>{naira(l.amountRequested.toString())} · {l.user.firstName} {l.user.lastName}<br /><span className="text-xs text-slate-500">{l.createdAt.toLocaleString("en-NG")}{l.adminNote ? ` · ${l.adminNote}` : ""}</span></span><StatusBadge s={l.status} /></li>)}</ul></div>
    </div>
  );
}
