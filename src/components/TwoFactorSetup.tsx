"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, Msg } from "./ui";

export function TwoFactorSetup({ role }: { role: "USER" | "ADMIN" }) {
  const router = useRouter();
  const [qr, setQr] = useState<{ qrDataUrl: string; manualKey: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState("");

  const run = async (fn: () => Promise<void>) => { setError(""); try { await fn(); } catch (e) { setError((e as Error).message); } };

  if (codes)
    return (
      <div className="space-y-3">
        <Msg ok="2FA is now on. Save these backup codes somewhere safe. They are shown only once and each works one time." />
        <pre className="rounded-xl bg-slate-100 p-4 font-mono text-sm text-slate-900">{codes.join("\n")}</pre>
        <button className="btn" onClick={() => router.push(role === "ADMIN" ? "/admin" : "/dashboard")}>I saved them, continue</button>
      </div>
    );

  if (!qr)
    return (
      <div className="space-y-3">
        <Msg error={error} />
        <button className="btn" onClick={() => run(async () => setQr(await api("/api/2fa/setup", { method: "POST" })))}>Set up authenticator app</button>
      </div>
    );

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const code = String(new FormData(e.currentTarget).get("code"));
        run(async () => setCodes((await api("/api/2fa/enable", { method: "POST", json: { code } })).backupCodes));
      }}
    >
      <p className="text-sm">Scan with Google Authenticator or Authy, then enter the 6-digit code.</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr.qrDataUrl} alt="2FA QR code" className="h-48 w-48 rounded-xl bg-white p-2" />
      <p className="text-xs text-slate-500">Can't scan? Enter this key: <code>{qr.manualKey}</code></p>
      <input name="code" inputMode="numeric" maxLength={6} required className="input w-40 tracking-widest" placeholder="123456" />
      <Msg error={error} />
      <div><button className="btn">Turn on 2FA</button></div>
    </form>
  );
}
