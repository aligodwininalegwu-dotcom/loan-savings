"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGroup, motion } from "motion/react";
import { BottomBar } from "./BottomBar";
import { Logo } from "./Logo";
import { NotificationBell } from "./NotificationBell";
import { ActionButton } from "./ui";

export function Shell({ name, links, children }: { name: string; links: { href: string; label: string }[]; children: React.ReactNode }) {
  const path = usePathname();
  // The most specific matching link is the active one.
  const active = [...links].sort((a, b) => b.href.length - a.href.length).find((l) => path === l.href || path.startsWith(l.href + "/"))?.href;

  return (
    <div className="min-h-screen">
      <header className="navy-surface sticky top-0 z-30 border-b-2 border-brass-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <Logo href="/dashboard" light />
          <LayoutGroup>
            <nav className="hidden gap-1 overflow-x-auto md:flex">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`relative whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${active === l.href ? "text-white" : "text-slate-300 hover:text-white"}`}
                >
                  {active === l.href && (
                    <motion.span layoutId="nav-pill" className="absolute inset-x-3 bottom-0 h-0.5 bg-brass-300" transition={{ type: "spring", stiffness: 380, damping: 32 }} />
                  )}
                  <span className="relative">{l.label}</span>
                </Link>
              ))}
            </nav>
          </LayoutGroup>
          <div className="ml-auto flex items-center gap-3 text-sm text-slate-300">
            <NotificationBell />
            <span className="hidden md:inline">{name}</span>
            <span className="hidden md:inline">
              <ActionButton url="/api/auth/logout" className="btn-onnavy">Sign out</ActionButton>
            </span>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 md:py-8">{children}</main>
      <BottomBar name={name} links={links} active={active} />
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
