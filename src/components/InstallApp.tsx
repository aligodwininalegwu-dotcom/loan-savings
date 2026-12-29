"use client";
import { Download } from "lucide-react";
import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void> };

// The browser offers this once, sometimes before the button is on screen, so catch it as soon as the code loads.
let saved: InstallEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    saved = e as InstallEvent;
    listeners.forEach((f) => f());
  });
}

/** "Install app" button, or short instructions for phones whose browser has no button of its own. */
export function InstallApp({ className = "", buttonClass = "btn-ghost" }: { className?: string; buttonClass?: string }) {
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState("");

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) return; // already installed and open as an app
    const update = () => setReady(!!saved);
    update();
    listeners.add(update);
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua)) setHint("To install: tap the Share button, then “Add to Home Screen”.");
    else if (/Android/.test(ua) && /Firefox/.test(ua)) setHint("To install: open the browser menu, then tap “Install” or “Add to Home screen”.");
    return () => { listeners.delete(update); };
  }, []);

  if (ready)
    return (
      <div className={className}>
        <button type="button" className={`${buttonClass} gap-2`} onClick={async () => { await saved?.prompt(); saved = null; setReady(false); }}>
          <Download size={16} /> Install the app
        </button>
      </div>
    );
  return hint ? <p className={`text-sm ${className}`}>{hint}</p> : null;
}
