"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export async function api(url: string, init: RequestInit & { json?: unknown } = {}) {
  const { json, ...rest } = init;
  const res = await fetch(url, {
    ...rest,
    ...(json !== undefined ? { body: JSON.stringify(json), headers: { "Content-Type": "application/json" } } : {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data;
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function Msg({ error, ok }: { error?: string; ok?: string }) {
  if (error) return <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>;
  if (ok) return <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700">{ok}</p>;
  return null;
}

/** Small helper for buttons that call an endpoint then refresh the page. */
export function ActionButton({
  url, method = "POST", body, children, className = "btn-ghost", confirm, promptNote,
}: { url: string; method?: string; body?: Record<string, unknown>; children: React.ReactNode; className?: string; confirm?: string; promptNote?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      className={className}
      disabled={busy}
      onClick={async () => {
        if (confirm && !window.confirm(confirm)) return;
        let extra = {};
        if (promptNote) {
          const note = window.prompt(promptNote);
          if (!note) return;
          extra = { note };
        }
        setBusy(true);
        try {
          await api(url, { method, json: { ...body, ...extra } });
          router.refresh();
        } catch (e) {
          alert((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
    </button>
  );
}
