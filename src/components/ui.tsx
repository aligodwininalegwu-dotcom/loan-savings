"use client";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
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

/** Password box with a show/hide eye button. */
export function PasswordInput({ name = "password", autoComplete }: { name?: string; autoComplete?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input name={name} type={show ? "text" : "password"} autoComplete={autoComplete} required className="input pr-11" />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 hover:text-slate-800"
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export function Msg({ error, ok }: { error?: string; ok?: string }) {
  if (error) return <p role="alert" className="rounded-xl bg-coral-400/15 px-3.5 py-2.5 text-sm text-coral-400 ring-1 ring-inset ring-coral-400/30">{error}</p>;
  if (ok) return <p className="rounded-xl bg-brand-500/15 px-3.5 py-2.5 text-sm text-brand-500 ring-1 ring-inset ring-brand-500/30">{ok}</p>;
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
