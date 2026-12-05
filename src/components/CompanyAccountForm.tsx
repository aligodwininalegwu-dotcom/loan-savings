"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, Field, Msg, PasswordInput } from "./ui";

export function CompanyAccountForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-4"
      autoComplete="off"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = Object.fromEntries(new FormData(form)) as Record<string, string>;
        setError(""); setOk("");
        if (d.accountNumber !== d.confirmNumber) return setError("The two account numbers don't match");
        if (!window.confirm(`Every customer will be told to pay into:\n\n${d.bankName}\n${d.accountName}\n${d.accountNumber}\n\nIs this exactly right?`)) return;
        setBusy(true);
        try {
          await api("/api/admin/company", { method: "POST", json: d });
          setOk("Saved. Customers see the new account straight away.");
          form.reset();
          router.refresh();
        } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
      }}
    >
      <Field label="Bank name"><input name="bankName" required maxLength={80} className="input" /></Field>
      <Field label="Account name" hint="Exactly as the bank has it"><input name="accountName" required maxLength={120} className="input" /></Field>
      <Field label="Account number"><input name="accountNumber" inputMode="numeric" pattern="\d{10}" title="10 digits" maxLength={10} required className="input tracking-widest" /></Field>
      <Field label="Account number again"><input name="confirmNumber" inputMode="numeric" maxLength={10} required className="input tracking-widest" /></Field>
      <Field label="Your password"><PasswordInput autoComplete="current-password" /></Field>
      <Field label="Authenticator code" hint="The 6 digits from your authenticator app"><input name="code" inputMode="numeric" pattern="\d{6}" maxLength={6} autoComplete="one-time-code" required className="input tracking-widest" /></Field>
      <Msg error={error} ok={ok} />
      <button className="btn w-full" disabled={busy}>{busy ? "Saving…" : "Save company account"}</button>
    </form>
  );
}
