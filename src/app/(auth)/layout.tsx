import { CheckCircle2, ShieldCheck } from "lucide-react";
import { InstallApp } from "@/components/InstallApp";
import { Logo } from "@/components/Logo";
import { Float } from "@/components/motion";
import { VaultDial } from "@/components/VaultDial";
import { config } from "@/lib/config";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="navy-surface relative isolate hidden flex-col justify-center overflow-hidden px-14 text-white lg:flex">
        <div className="lights" aria-hidden="true"><i /><i /><i /></div>
        <Logo light />
        <div className="mt-10 flex items-center gap-6">
          <VaultDial className="h-52 w-52 shrink-0" />
          <div className="space-y-5">
            <Float>
              <div className="float-card">
                <CheckCircle2 className="shrink-0 text-brand-500" size={20} />
                Deposit verified
              </div>
            </Float>
            <Float className="pl-6" delay={1.2} y={12}>
              <div className="float-card">
                <ShieldCheck className="shrink-0 text-brass-500" size={20} />
                Two-step login
              </div>
            </Float>
          </div>
        </div>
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
          <InstallApp className="mt-4 text-center text-slate-600" />
          <p className="mt-4 text-center text-xs text-slate-500"><a href="/privacy" className="underline hover:text-slate-900">Privacy notice</a></p>
        </div>
      </div>
    </main>
  );
}
