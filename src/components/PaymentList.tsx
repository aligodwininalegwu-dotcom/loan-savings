import { naira } from "@/lib/config";
import { StatusBadge } from "./Shell";
import { ActionButton } from "./ui";
import { day } from "./Schedule";

type Payment = {
  id: string;
  amount: { toString(): string };
  status: string;
  adminNote: string | null;
  createdAt: Date;
  paidOn: Date | null;
  method: string | null;
  reference: string | null;
  receiptUrl: string | null;
  recordedByAdmin: boolean;
};

const how: Record<string, string> = { CASH: "cash", TRANSFER: "bank transfer", OTHER: "other" };

/** Payments on one loan, newest first. With `admin`, shows receipts and lets typed-in payments be reversed. */
export function PaymentList({ payments, admin = false }: { payments: Payment[]; admin?: boolean }) {
  const rows = [...payments].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return (
    <ul className="divide-y text-sm">
      {rows.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <div>
            <p className="font-medium">{naira(p.amount.toString())}</p>
            <p className="text-xs text-slate-500">
              {day(p.paidOn ?? p.createdAt)} · {p.recordedByAdmin ? `recorded by the company (${how[p.method ?? "OTHER"]})` : "receipt uploaded"}
              {p.reference ? ` · ${p.reference}` : ""}
              {p.adminNote ? ` · ${p.adminNote}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {admin && p.receiptUrl && <a href={`/api/files/${p.receiptUrl}`} target="_blank" rel="noreferrer" className="btn-ghost">Receipt</a>}
            {admin && p.recordedByAdmin && p.status === "VERIFIED" && (
              <ActionButton url={`/api/admin/repayments/${p.id}/reverse`} promptNote={`Reverse ${naira(p.amount.toString())}? Type the reason:`}>Reverse</ActionButton>
            )}
            <StatusBadge s={p.recordedByAdmin && p.status === "REJECTED" ? "REVERSED" : p.status} />
          </div>
        </li>
      ))}
    </ul>
  );
}
