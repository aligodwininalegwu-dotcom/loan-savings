"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpFromLine, Banknote, Building2, ClipboardCheck, History, House, KeyRound, ListChecks, LogOut, Menu, PiggyBank, ShieldCheck, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { ActionButton } from "./ui";

type Item = { href: string; label: string };

const look: Record<string, { icon: typeof House; short?: string }> = {
  "/dashboard": { icon: House, short: "Home" },
  "/dashboard/savings": { icon: PiggyBank },
  "/dashboard/withdraw": { icon: ArrowUpFromLine },
  "/dashboard/loans": { icon: Banknote },
  "/account/password": { icon: KeyRound },
  "/account/security": { icon: ShieldCheck },
  "/admin": { icon: ClipboardCheck, short: "Review" },
  "/admin/loans": { icon: Banknote, short: "Loans" },
  "/admin/withdrawals": { icon: ArrowUpFromLine, short: "Payouts" },
  "/admin/company": { icon: Building2 },
  "/admin/users": { icon: Users },
  "/admin/transactions": { icon: History },
  "/admin/audit": { icon: ListChecks },
};

/** Phone navigation, like a banking app: four tabs at the bottom and everything else under "More". */
export function BottomBar({ name, links, active }: { name: string; links: Item[]; active?: string }) {
  const [open, setOpen] = useState(false);
  const tabs = links.slice(0, 4);
  const rest = links.slice(4);
  const inMore = rest.some((l) => l.href === active);

  useEffect(() => setOpen(false), [active]);

  const tab = "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold";
  return (
    <div className="md:hidden">
      {open && (
        <>
          <button type="button" aria-label="Close menu" className="fixed inset-0 z-30 bg-navy-900/50" onClick={() => setOpen(false)} />
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-40 rounded-t-2xl bg-white p-3 shadow-2xl"
          >
            <p className="px-3 py-2 text-sm text-slate-500">Signed in as <span className="font-semibold text-slate-900">{name}</span></p>
            {rest.map((l) => {
              const Icon = look[l.href]?.icon ?? ShieldCheck;
              return (
                <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold ${active === l.href ? "bg-slate-100 text-slate-900" : "text-slate-700"}`}>
                  <Icon size={18} className="text-brass-500" /> {l.label}
                </Link>
              );
            })}
            <div className="mt-2 border-t border-slate-200 pt-3">
              <ActionButton url="/api/auth/logout" className="btn-ghost w-full gap-2"><LogOut size={16} /> Sign out</ActionButton>
            </div>
          </motion.div>
        </>
      )}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
        {tabs.map((l) => {
          const Icon = look[l.href]?.icon ?? House;
          const on = active === l.href && !open;
          return (
            <Link key={l.href} href={l.href} aria-current={on ? "page" : undefined} className={`${tab} ${on ? "text-slate-900" : "text-slate-500"}`}>
              <span className={`rounded-full px-4 py-0.5 ${on ? "bg-brass-200" : ""}`}><Icon size={20} /></span>
              {look[l.href]?.short ?? l.label}
            </Link>
          );
        })}
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={`${tab} ${open || inMore ? "text-slate-900" : "text-slate-500"}`}>
          <span className={`rounded-full px-4 py-0.5 ${open || inMore ? "bg-brass-200" : ""}`}><Menu size={20} /></span>
          More
        </button>
      </nav>
    </div>
  );
}
