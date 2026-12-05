import { db } from "@/lib/db";
import { getCompanyAccount } from "@/lib/company";
import { config, naira } from "@/lib/config";
import { requireUser } from "@/lib/session";
import { SavingsForm } from "@/components/SavingsForm";
import { StatusBadge } from "@/components/Shell";

export default async function Savings() {
  const u = await requireUser();
  const txs = await db.savingsTransaction.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, take: 50 });
  const c = await getCompanyAccount();
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-5">
        <div className="card">
          <h2 className="mb-2 font-bold">Transfer to</h2>
          <dl className="space-y-1 text-sm">
            <div><dt className="inline text-slate-500">Bank: </dt><dd className="inline font-medium">{c.bankName}</dd></div>
            <div><dt className="inline text-slate-500">Account name: </dt><dd className="inline font-medium">{c.accountName}</dd></div>
            <div><dt className="inline text-slate-500">Account number: </dt><dd className="inline text-lg font-bold">{c.accountNumber}</dd></div>
          </dl>
        </div>
        <div className="card"><h2 className="mb-3 font-bold">After you transfer</h2><SavingsForm /></div>
      </div>
      <div className="card">
        <h2 className="mb-3 font-bold">Your deposits</h2>
        {txs.length === 0 ? <p className="text-sm text-slate-500">Nothing yet.</p> : (
          <ul className="divide-y text-sm">
            {txs.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 py-2">
                <div><p className="font-medium">{naira(t.amount.toString())}</p><p className="text-xs text-slate-500">{t.createdAt.toLocaleDateString("en-NG")}{t.adminNote ? ` · ${t.adminNote}` : ""}</p></div>
                <StatusBadge s={t.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
