"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, Field, Msg } from "./ui";

export function SavingsForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(""); setOk(""); setBusy(true);
        const form = e.currentTarget;
        try {
          await api("/api/savings", { method: "POST", body: new FormData(form) });
          setOk("Received. Your balance updates after an admin verifies your receipt.");
          form.reset();
          router.refresh();
        } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
      }}
    >
      <Field label="Amount you transferred (₦)"><input name="amount" type="number" min={1000} step="0.01" required className="input" /></Field>
      <Field label="Transfer reference (optional)"><input name="reference" maxLength={80} className="input" /></Field>
      <Field label="Payment receipt" hint="JPG, PNG or PDF, max 4MB"><input name="receipt" type="file" accept="image/jpeg,image/png,application/pdf" required className="input" /></Field>
      <Msg error={error} ok={ok} />
      <button className="btn w-full" disabled={busy}>{busy ? "Uploading…" : "I have transferred"}</button>
    </form>
  );
}
