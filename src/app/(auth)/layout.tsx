import { CheckCircle2, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Float } from "@/components/motion";
import { config } from "@/lib/config";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-2">
      <div className="hidden lg:block">
        <Logo />
        <h2 className="mt-10 max-w-md text-5xl font-extrabold leading-[1.05]">Your savings, one verified deposit at a time.</h2>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-slate-600">
          Save {"₦" + config.minSavingsForLoan.toLocaleString()} and your loan application opens up.
        </p>
        <div className="relative mt-12 h-40 max-w-sm">
          <Float className="absolute left-0 top-0">
            <div className="glass flex items-center gap-3 !rounded-2xl px-4 py-3 text-sm">
              <CheckCircle2 className="text-brand-500" size={20} />
              <span className="font-semibold text-slate-900">Deposit verified</span>
            </div>
          </Float>
          <Float className="absolute left-16 top-20" delay={1.2} y={12}>
            <div className="glass flex items-center gap-3 !rounded-2xl px-4 py-3 text-sm">
              <ShieldCheck className="text-brand-500" size={20} />
              <span className="font-semibold text-slate-900">Two-step login on</span>
            </div>
          </Float>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center lg:hidden"><Logo /></div>
        <div className="glass p-7 sm:p-8">{children}</div>
        <p className="mt-4 text-center text-xs text-slate-500"><a href="/privacy" className="underline hover:text-slate-900">Privacy notice</a></p>
      </div>
    </main>
  );
}
