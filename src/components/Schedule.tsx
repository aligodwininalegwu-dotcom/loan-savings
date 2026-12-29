import { naira } from "@/lib/config";
import { fromKobo, type summarise } from "@/lib/repayment";

export const day = (d: Date) => d.toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric" });

const tone: Record<string, string> = { PAID: "text-brand-500", OVERDUE: "text-coral-400", "PART PAID": "text-gold-400", DUE: "text-slate-500" };
const words: Record<string, string> = { PAID: "Paid", OVERDUE: "Overdue", "PART PAID": "Part paid", DUE: "Not yet due" };

export function ProgressBar({ paid, total }: { paid: number; total: number }) {
  const pct = total ? Math.min(100, (paid / total) * 100) : 0;
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Repaid">
      <div className="h-full rounded-full bg-brand-500 transition-all duration-700" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function ScheduleTable({ rows }: { rows: ReturnType<typeof summarise>["rows"] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-slate-500"><tr><th className="py-1">#</th><th>Due</th><th className="text-right">Amount</th><th className="text-right">Still owed</th><th className="text-right">Status</th></tr></thead>
        <tbody className="divide-y">
          {rows.map((r) => (
            <tr key={r.number}>
              <td className="py-2">{r.number}</td>
              <td>{day(r.dueDate)}</td>
              <td className="text-right">{naira(fromKobo(r.amount))}</td>
              <td className="text-right">{naira(fromKobo(r.owing))}</td>
              <td className={`text-right font-semibold ${tone[r.status]}`}>{words[r.status]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
