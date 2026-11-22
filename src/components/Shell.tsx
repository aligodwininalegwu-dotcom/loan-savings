import Link from "next/link";
import { ActionButton } from "./ui";

export function Shell({ name, links, children }: { name: string; links: { href: string; label: string }[]; children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <span className="font-extrabold text-brand-700">TrustSave</span>
          <nav className="flex flex-wrap gap-x-4 text-sm">
            {links.map((l) => <Link key={l.href} href={l.href} className="text-slate-600 hover:text-brand-700">{l.label}</Link>)}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm text-slate-500">
            <span className="hidden sm:inline">{name}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}

function LogoutButton() {
  return <ActionButton url="/api/auth/logout" className="btn-ghost">Sign out</ActionButton>;
}

export function StatusBadge({ s }: { s: string }) {
  const c = s === "VERIFIED" || s === "APPROVED" ? "bg-green-100 text-green-800" : s === "REJECTED" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800";
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${c}`}>{s}</span>;
}
