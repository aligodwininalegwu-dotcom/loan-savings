"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, Msg } from "./ui";

/** A required tickbox. Never pre-ticked. */
export function ConsentBox({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-slate-700">
      <input type="checkbox" name={name} required className="mt-1 h-4 w-4 shrink-0 accent-[#2df2b1]" />
      <span>{children}</span>
    </label>
  );
}

export function PrivacyLink() {
  // New tab, so a half-filled form isn't lost.
  return <Link href="/privacy" target="_blank" className="font-semibold text-brand-500 underline">Privacy Notice</Link>;
}

/** Shown to customers who registered before the current notice. */
export function AcceptPrivacy() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="card mx-auto max-w-xl space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(""); setBusy(true);
        try {
          await api("/api/privacy/accept", { method: "POST", json: { acceptPrivacy: true } });
          router.refresh();
        } catch (err) { setError((err as Error).message); setBusy(false); }
      }}
    >
      <h1 className="text-2xl font-bold">Please read our privacy notice</h1>
      <p className="text-sm text-slate-600">It explains what we collect about you and what you can do about it. Agree to it to continue to your account.</p>
      <ConsentBox name="acceptPrivacy">I have read the <PrivacyLink /> and agree to my information being used as it describes.</ConsentBox>
      <Msg error={error} />
      <button className="btn" disabled={busy}>Agree and continue</button>
    </form>
  );
}
