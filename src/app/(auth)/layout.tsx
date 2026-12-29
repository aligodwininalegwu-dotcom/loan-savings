import { CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/Logo";
import { VaultDial } from "@/components/VaultDial";
import { config } from "@/lib/config";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="navy-surface hidden flex-col justify-center px-14 text-white lg:flex">
        <Logo light />
        <VaultDial className="mt-10 h-52 w-52 shrink-0" />
        <h2 className="mt-8 max-w-md text-4xl font-semibold leading-tight !text-white">Your savings, one verified deposit at a time.</h2>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-slate-300">
          Save {"₦" + config.minSavingsForLoan.toLocaleString()} and your loan application opens up.
        </p>
        <ul className="mt-10 space-y-3 text-slate-200">
          {["Deposits checked by a person", "Two-step login available", "Private documents"].map((t) => (
            <li key={t} className="flex items-center gap-3"><CheckCircle2 size={18} className="text-brass-300" />{t}</li>
          ))}
        </ul>
      </div>

      <div className="flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex flex-col items-center gap-4 lg:hidden">
            <Logo />
            <div className="navy-surface rounded-full p-1.5"><VaultDial className="h-24 w-24" /></div>
          </div>
          <div className="glass p-7 sm:p-8">{children}</div>
          <p className="mt-4 text-center text-xs text-slate-500"><a href="/privacy" className="underline hover:text-slate-900">Privacy notice</a></p>
        </div>
      </div>
    </main>
  );
}
