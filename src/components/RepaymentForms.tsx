"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, Field, Msg } from "./ui";

/** Admin: record money already received from a borrower (cash, or a transfer with no uploaded receipt). */
export function RecordPaymentForm({ loanId, name, owed, pending, today, earliest }: { loanId: string; name: string; owed: number; pending: number; today: string; earliest: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  const money = (n: number) => "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (
    <form
      className="space-y-3 rounded-xl border p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = Object.fromEntries(new FormData(form)) as Record<string, string>;
        if (!window.confirm(`Record ${money(Number(d.amount))} received from ${name}? It comes off their balance straight away.`)) return;
        setError(""); setOk(""); setBusy(true);
        try {
          await api(`/api/admin/loans/${loanId}/payments`, { method: "POST", json: { ...d, reference: d.reference || undefined } });
          setOk("Payment recorded.");
          form.reset();
          router.refresh();
        } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
      }}
    >
      <h3 className="font-bold">Record a payment you received</h3>
      {pending > 0 && (
        <p className="rounded-xl bg-gold-400/15 px-3.5 py-2.5 text-sm text-gold-400">
          {name} has {money(pending)} in uploaded receipts waiting. If this is the same money, verify the receipt instead, or it will be counted twice.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Amount received (₦)"><input name="amount" type="number" min={0.01} max={owed} step="0.01" required className="input" /></Field>
        <Field label="How it was paid">
          <select name="method" required defaultValue="CASH" className="input">
            <option value="CASH">Cash</option>
            <option value="TRANSFER">Bank transfer</option>
            <option value="OTHER">Other</option>
          </select>
        </Field>
        <Field label="Date received"><input name="paidOn" type="date" required defaultValue={today} min={earliest} max={today} className="input" /></Field>
        <Field label="Receipt number or note (optional)"><input name="reference" maxLength={80} className="input" /></Field>
      </div>
      <Msg error={error} ok={ok} />
      <button className="btn" disabled={busy}>{busy ? "Saving…" : "Record payment"}</button>
    </form>
  );
}

/** Admin: record that the loan money has been sent, and fix the repayment terms. */
export function PayoutForm({ loanId, principal, today }: { loanId: string; principal: number; today: string }) {
  const router = useRouter();
  const [rate, setRate] = useState("");
  const [count, setCount] = useState("");
  const [frequency, setFrequency] = useState("MONTHLY");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const money = (n: number) => "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const total = principal + Math.round(principal * Number(rate || 0)) / 100;
  const n = Math.floor(Number(count));
  const ready = rate !== "" && n >= 1;

  return (
    <form
      className="mt-3 space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        if (!window.confirm(`Confirm you have ALREADY sent ${money(principal)}. Total to be repaid: ${money(total)}. These terms can't be changed afterwards.`)) return;
        setError(""); setBusy(true);
        try {
          await api(`/api/admin/loans/${loanId}/payout`, { method: "POST", json: { action: "payout", interestPercent: rate, installments: count, frequency, paidOutOn: fd.get("paidOutOn"), reference: fd.get("reference") || undefined } });
          router.refresh();
        } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
      }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Interest (% of loan, whole term)"><input type="number" min={0} max={100} step="0.01" required value={rate} onChange={(e) => setRate(e.target.value)} className="input" /></Field>
        <Field label="Number of payments"><input type="number" min={1} max={104} step={1} required value={count} onChange={(e) => setCount(e.target.value)} className="input" /></Field>
        <Field label="How often">
          <select value={frequency} onChange={(e) => setFrequency(e.target.value)} className="input">
            <option value="MONTHLY">Monthly</option>
            <option value="WEEKLY">Weekly</option>
          </select>
        </Field>
        <Field label="Date you sent the money"><input name="paidOutOn" type="date" required defaultValue={today} max={today} className="input" /></Field>
        <div className="sm:col-span-2"><Field label="Transfer reference (optional)"><input name="reference" maxLength={80} className="input" /></Field></div>
      </div>
      {ready && <p className="text-sm text-slate-700">Total to repay <b>{money(total)}</b>, about <b>{money(total / n)}</b> {frequency === "MONTHLY" ? "a month" : "a week"} for {n} {n === 1 ? "payment" : "payments"}.</p>}
      <Msg error={error} />
      <button className="btn" disabled={busy}>{busy ? "Saving…" : "Record payout"}</button>
    </form>
  );
}

/** Customer: submit proof of a repayment. */
export function RepayForm({ loanId, max, suggested }: { loanId: string; max: number; suggested: number }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(""); setOk(""); setBusy(true);
        const form = e.currentTarget;
        try {
          await api(`/api/loans/${loanId}/repayments`, { method: "POST", body: new FormData(form) });
          setOk("Received. Your balance updates after your receipt is verified.");
          form.reset();
          router.refresh();
        } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
      }}
    >
      <Field label="Amount you paid (₦)"><input name="amount" type="number" min={100} max={max} step="0.01" required defaultValue={Math.min(suggested, max)} key={suggested} className="input" /></Field>
      <Field label="Transfer reference (optional)"><input name="reference" maxLength={80} className="input" /></Field>
      <Field label="Payment receipt" hint="JPG, PNG or PDF, max 4MB"><input name="receipt" type="file" accept="image/jpeg,image/png,application/pdf" required className="input" /></Field>
      <Msg error={error} ok={ok} />
      <button className="btn w-full" disabled={busy}>{busy ? "Uploading…" : "I have paid"}</button>
    </form>
  );
}
