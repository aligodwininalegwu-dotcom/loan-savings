"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api, Field, Msg, PasswordInput } from "./ui";
import { ConsentBox, PrivacyLink } from "./Consent";

function useSubmit(fn: (d: Record<string, string>) => Promise<void>) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return {
    error, busy,
    onSubmit: async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setError(""); setBusy(true);
      try { await fn(Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>); }
      catch (err) { setError((err as Error).message); }
      finally { setBusy(false); }
    },
  };
}

export function LoginForm() {
  const router = useRouter();
  const f = useSubmit(async (d) => {
    const r = await api("/api/auth/login", { method: "POST", json: d });
    router.push(r.twoFactorRequired ? "/login/2fa" : r.role === "ADMIN" ? "/admin" : "/dashboard");
    router.refresh();
  });
  return (
    <form onSubmit={f.onSubmit} className="space-y-4">
      <Field label="Email"><input name="email" type="email" autoComplete="email" required className="input" /></Field>
      <Field label="Password"><PasswordInput autoComplete="current-password" /></Field>
      <Msg error={f.error} />
      <button className="btn w-full" disabled={f.busy}>{f.busy ? "Signing in…" : "Sign in"}</button>
      <div className="flex justify-between text-sm">
        <Link href="/forgot-password" className="text-brand-700 hover:underline">Forgot password?</Link>
        <Link href="/register" className="text-brand-700 hover:underline">Create account</Link>
      </div>
    </form>
  );
}

export function TwoFactorLoginForm() {
  const router = useRouter();
  const f = useSubmit(async (d) => {
    const r = await api("/api/auth/2fa", { method: "POST", json: d });
    router.push(r.role === "ADMIN" ? "/admin" : "/dashboard");
    router.refresh();
  });
  return (
    <form onSubmit={f.onSubmit} className="space-y-4">
      <Field label="Authenticator code" hint="6-digit code, or one of your backup codes">
        <input name="code" inputMode="numeric" autoComplete="one-time-code" required className="input tracking-widest" />
      </Field>
      <Msg error={f.error} />
      <button className="btn w-full" disabled={f.busy}>Verify</button>
    </form>
  );
}

export function RegisterForm() {
  const [sentTo, setSentTo] = useState("");
  const f = useSubmit(async (d) => {
    await api("/api/auth/register", { method: "POST", json: { ...d, acceptPrivacy: d.acceptPrivacy === "on" } });
    setSentTo(d.email);
  });
  if (sentTo) return (
    <div className="space-y-4">
      <Msg ok={`Almost done. We sent a link to ${sentTo}. Open it to confirm your email, then sign in. Check your spam folder too.`} />
      <Link href="/login" className="btn w-full">Go to sign in</Link>
    </div>
  );
  return (
    <form onSubmit={f.onSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="First name"><input name="firstName" required className="input" /></Field>
        <Field label="Last name"><input name="lastName" required className="input" /></Field>
      </div>
      <Field label="Email"><input name="email" type="email" required className="input" /></Field>
      <Field label="Phone"><input name="phone" type="tel" placeholder="08012345678" required className="input" /></Field>
      <Field label="Password" hint="8+ characters with upper, lower, number and a symbol">
        <PasswordInput autoComplete="new-password" />
      </Field>
      <ConsentBox name="acceptPrivacy">I have read the <PrivacyLink /> and agree to my information being used as it describes.</ConsentBox>
      <Msg error={f.error} />
      <button className="btn w-full" disabled={f.busy}>Create account</button>
      <p className="text-center text-sm">Have an account? <Link href="/login" className="text-brand-700 hover:underline">Sign in</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const [sent, setSent] = useState(false);
  const f = useSubmit(async (d) => { await api("/api/auth/forgot-password", { method: "POST", json: d }); setSent(true); });
  if (sent) return <Msg ok="If that email has an account, a reset link is on its way. It expires in 30 minutes." />;
  return (
    <form onSubmit={f.onSubmit} className="space-y-4">
      <Field label="Email"><input name="email" type="email" required className="input" /></Field>
      <Msg error={f.error} />
      <button className="btn w-full" disabled={f.busy}>Send reset link</button>
    </form>
  );
}

export function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const router = useRouter();
  const [done, setDone] = useState(false);
  const f = useSubmit(async (d) => {
    await api("/api/auth/reset-password", { method: "POST", json: { token, password: d.password } });
    setDone(true);
    setTimeout(() => router.push("/login"), 1500);
  });
  if (done) return <Msg ok="Password changed. All devices were signed out. Redirecting to sign in…" />;
  return (
    <form onSubmit={f.onSubmit} className="space-y-4">
      <Field label="New password" hint="8+ characters with upper, lower, number and a symbol">
        <PasswordInput autoComplete="new-password" />
      </Field>
      <Msg error={f.error} />
      <button className="btn w-full" disabled={f.busy || !token}>Set new password</button>
    </form>
  );
}

export function VerifyEmailForm() {
  const token = useSearchParams().get("token") ?? "";
  const [done, setDone] = useState(false);
  const f = useSubmit(async () => { await api("/api/auth/verify-email", { method: "POST", json: { token } }); setDone(true); });
  if (done) return <div className="space-y-4"><Msg ok="Your email is confirmed." /><Link href="/login" className="btn w-full">Sign in</Link></div>;
  return (
    <form onSubmit={f.onSubmit} className="space-y-4">
      <p className="text-sm text-slate-600">Press the button to finish setting up your account.</p>
      <Msg error={f.error} />
      <button className="btn w-full" disabled={f.busy || !token}>Confirm my email</button>
    </form>
  );
}
