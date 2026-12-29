import { config } from "@/lib/config";

const rows = [
  { date: "3 Mar", what: "Deposit verified", amount: "+15,000.00", balance: "15,000.00" },
  { date: "17 Mar", what: "Deposit verified", amount: "+13,500.00", balance: "28,500.00" },
  { date: "31 Mar", what: "Deposit verified", amount: "+10,000.00", balance: "38,500.00" },
];

/** The home page's signature: what saving here looks like, written up like a bank passbook. */
export function Passbook() {
  const goal = config.minSavingsForLoan;
  const pct = Math.min(100, (38500 / goal) * 100);
  return (
    <figure className="overflow-hidden rounded-xl bg-white text-slate-900 shadow-2xl shadow-black/30">
      <figcaption className="flex items-baseline justify-between border-b-2 border-brass-500 px-5 py-4">
        <span className="font-display text-lg font-bold">Savings passbook</span>
        <span className="text-xs text-slate-500">Example</span>
      </figcaption>
      <table className="w-full text-sm">
        <thead className="text-xs text-slate-500">
          <tr>
            <th className="px-5 py-2 text-left font-semibold">Date</th>
            <th className="text-left font-semibold">Details</th>
            <th className="whitespace-nowrap pr-5 text-right font-semibold sm:pr-0">Amount (₦)</th>
            <th className="hidden px-5 text-right font-semibold sm:table-cell">Balance (₦)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.date} className="border-t border-slate-200">
              <td className="whitespace-nowrap px-5 py-3 text-slate-500">{r.date}</td>
              <td>{r.what}</td>
              <td className="pr-5 text-right font-semibold text-brand-500 sm:pr-0">{r.amount}</td>
              <td className="hidden px-5 text-right sm:table-cell">{r.balance}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-slate-200 bg-slate-50 px-5 py-4">
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-slate-600">Towards your loan</span>
          <span className="font-semibold">₦38,500 of ₦{goal.toLocaleString()}</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full bg-brass-500" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </figure>
  );
}
