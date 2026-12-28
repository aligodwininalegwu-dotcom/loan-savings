"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, Field, Msg, PasswordInput } from "./ui";

const money = (n: number) => "₦" + n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function WithdrawForm({ available }: { available: number }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = Object.fromEntries(new FormData(form)) as Record<string, string>;
        if (!window.confirm(`Ask for ${money(Number(d.amount))} to be sent to ${d.bankName}, ${d.accountNumber} (${d.accountName})?`)) return;
        setError(""); setOk(""); setBusy(true);
        try {
          await api("/api/withdrawals", { method: "POST", json: d });
          setOk("Request sent. Your balance changes once the money has been sent to you.");
          form.reset();
          router.refresh();
        } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
      }}
    >
      <Field label="Amount (₦)"><input name="amount" type="number" min={100} max={available} step="0.01" required className="input" /></Field>
      <Field label="Your bank"><input name="bankName" required maxLength={80} className="input" /></Field>
      <Field label="Account number"><input name="accountNumber" inputMode="numeric" pattern="\d{10}" title="10 digits" maxLength={10} required className="input" /></Field>
      <Field label="Account name"><input name="accountName" required maxLength={120} className="input" /></Field>
      <Field label="Your Kratoss Vault password" hint="Needed to protect your money"><PasswordInput autoComplete="current-password" /></Field>
      <Msg error={error} ok={ok} />
      <button className="btn w-full" disabled={busy}>{busy ? "Sending…" : "Request withdrawal"}</button>
    </form>
  );
}

/** Admin: confirm the money has been sent. */
export function MarkPaid({ id, amount, to }: { id: string; amount: number; to: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn"
      disabled={busy}
      onClick={async () => {
        const reference = window.prompt(`Have you ALREADY sent ${money(amount)} to ${to}? This lowers the customer's savings and can't be undone.\n\nType the transfer reference, then OK:`);
        if (reference === null) return;
        if (!reference.trim()) return alert("Type the transfer reference from your bank.");
        setBusy(true);
        try {
          await api(`/api/admin/withdrawals/${id}`, { method: "POST", json: { decision: "PAID", reference } });
          router.refresh();
        } catch (e) { alert((e as Error).message); } finally { setBusy(false); }
      }}
    >
      Mark as sent
    </button>
  );
}
