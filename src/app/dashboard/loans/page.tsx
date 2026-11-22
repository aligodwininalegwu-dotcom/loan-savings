import Link from "next/link";
import { db } from "@/lib/db";
import { naira } from "@/lib/config";
import { requireUser } from "@/lib/session";
import { StatusBadge } from "@/components/Shell";

export default async function Loans() {
  const u = await requireUser();
  const loans = await db.loanApplication.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" } });
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Your loans</h1><Link href="/dashboard/loans/apply" className="btn">Apply for a loan</Link></div>
      <div className="card">
        {loans.length === 0 ? <p className="text-sm text-slate-500">No applications yet.</p> : (
          <ul className="divide-y text-sm">
            {loans.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-2 py-2">
                <div><p className="font-medium">{naira(l.amountRequested.toString())}</p><p className="text-xs text-slate-500">{l.createdAt.toLocaleDateString("en-NG")} · {l.purpose.slice(0, 60)}{l.adminNote ? ` · ${l.adminNote}` : ""}</p></div>
                <StatusBadge s={l.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
