"use client";
import { useState } from "react";
import { api, Msg } from "./ui";

// A button, not an automatic action: email scanners open links, and mustn't unsubscribe people.
export function UnsubscribeButtons({ u, s }: { u: string; s: string }) {
  const [state, setState] = useState<"ask" | "stopped" | "on">("ask");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = async (stop: boolean) => {
    setError(""); setBusy(true);
    try {
      await api("/api/unsubscribe", { method: "POST", json: { u, s, stop } });
      setState(stop ? "stopped" : "on");
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      {state === "ask" && <p className="text-sm text-slate-600">You won&apos;t get the weekly email about saving any more. Messages about your money, such as deposits and password resets, still arrive.</p>}
      {state === "stopped" && <Msg ok="Done. You won't get savings reminders any more." />}
      {state === "on" && <Msg ok="Reminders are back on." />}
      <Msg error={error} />
      {state === "stopped"
        ? <button className="btn-ghost" disabled={busy} onClick={() => set(false)}>Turn reminders back on</button>
        : <button className="btn" disabled={busy} onClick={() => set(true)}>Stop reminders</button>}
    </div>
  );
}
