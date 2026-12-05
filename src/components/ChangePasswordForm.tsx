"use client";
import { useState } from "react";
import { api, Field, Msg, PasswordInput } from "./ui";

export function ChangePasswordForm() {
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
        setError(""); setOk("");
        if (d.password !== d.again) return setError("The two new passwords don't match");
        setBusy(true);
        try {
          await api("/api/account/password", { method: "POST", json: { current: d.current, password: d.password } });
          setOk("Password changed. Any other devices have been signed out.");
          form.reset();
        } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
      }}
    >
      <Field label="Current password"><PasswordInput name="current" autoComplete="current-password" /></Field>
      <Field label="New password" hint="8+ characters with upper, lower, number and a symbol"><PasswordInput autoComplete="new-password" /></Field>
      <Field label="New password again"><PasswordInput name="again" autoComplete="new-password" /></Field>
      <Msg error={error} ok={ok} />
      <button className="btn w-full" disabled={busy}>{busy ? "Saving…" : "Change password"}</button>
    </form>
  );
}
