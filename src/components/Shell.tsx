"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGroup, motion } from "motion/react";
import { Logo } from "./Logo";
import { NotificationBell } from "./NotificationBell";
import { ActionButton } from "./ui";

export function Shell({ name, links, children }: { name: string; links: { href: string; label: string }[]; children: React.ReactNode }) {
  const path = usePathname();
  // The most specific matching link is the active one.
  const active = [...links].sort((a, b) => b.href.length - a.href.length).find((l) => path === l.href || path.startsWith(l.href + "/"))?.href;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 px-3 pt-3">
        <div className="glass mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 !rounded-2xl px-4 py-2.5">
          <Logo href="/dashboard" />
          <LayoutGroup>
            <nav className="order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`relative whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${active === l.href ? "text-slate-900" : "text-slate-500 hover:text-slate-900"}`}
                >
                  {active === l.href && (
                    <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-lg bg-white/10 ring-1 ring-inset ring-white/15" transition={{ type: "spring", stiffness: 380, damping: 32 }} />
                  )}
                  <span className="relative">{l.label}</span>
                </Link>
              ))}
            </nav>
          </LayoutGroup>
          <div className="ml-auto flex items-center gap-3 text-sm text-slate-500">
            <NotificationBell />
            <span className="hidden sm:inline">{name}</span>
            <ActionButton url="/api/auth/logout" className="btn-ghost">Sign out</ActionButton>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}

export function StatusBadge({ s }: { s: string }) {
  const c =
    s === "VERIFIED" || s === "APPROVED" || s === "REPAID" || s === "PAID"
      ? "bg-brand-500/15 text-brand-500 ring-brand-500/30"
      : s === "REJECTED" || s === "REVERSED"
        ? "bg-coral-400/15 text-coral-400 ring-coral-400/30"
        : "bg-gold-400/15 text-gold-400 ring-gold-400/30";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${c}`}>{s[0] + s.slice(1).toLowerCase()}</span>;
}
