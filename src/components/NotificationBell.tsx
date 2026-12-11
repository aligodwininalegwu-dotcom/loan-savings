"use client";
import { Bell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

type Item = { id: string; title: string; body: string; href: string | null; readAt: string | null; createdAt: string };

const ago = (iso: string) => {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" });
};

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<Item[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const lastUnread = useRef(0);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/notifications", { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      setItems(d.items);
      setUnread(d.unread);
      // Tell the page to refresh when something new arrives (new deposit in the admin queue, for example).
      if (!first.current && d.unread > lastUnread.current) router.refresh();
      lastUnread.current = d.unread;
      first.current = false;
    } catch { /* offline: try again next time */ }
  }, [router]);

  useEffect(() => {
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 30_000);
    const v = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", v);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", v); };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const mark = async (body: object) => {
    await fetch("/api/notifications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => {});
    load();
  };

  return (
    <div className="relative" ref={box}>
      <button
        className="btn-ghost relative !px-2.5"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-coral-400 px-1 text-[11px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-white/15 bg-[#0e1420] p-2 shadow-2xl shadow-black/60">
          <div className="flex items-center justify-between px-2 py-1.5">
            <p className="font-bold text-slate-900">Notifications</p>
            {unread > 0 && <button className="text-xs font-semibold text-brand-500 hover:underline" onClick={() => mark({ all: true })}>Mark all as read</button>}
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {items.length === 0 && <li className="px-2 py-6 text-center text-sm text-slate-500">Nothing yet.</li>}
            {items.map((n) => (
              <li key={n.id}>
                <button
                  className={`block w-full rounded-xl px-2.5 py-2 text-left transition hover:bg-white/10 ${n.readAt ? "" : "bg-white/5"}`}
                  onClick={async () => {
                    if (!n.readAt) await mark({ id: n.id });
                    setOpen(false);
                    if (n.href) router.push(n.href);
                  }}
                >
                  <span className="flex items-start gap-2">
                    {!n.readAt && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-label="unread" />}
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-900">{n.title}</span>
                      <span className="block text-xs text-slate-600">{n.body}</span>
                      <span className="mt-0.5 block text-[11px] text-slate-500">{ago(n.createdAt)}</span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
