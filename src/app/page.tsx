import Link from "next/link";
import { CheckCircle2, Fingerprint, LockKeyhole, ScanFace, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/Logo";
import { CountUp, Float, GoalRing, Reveal } from "@/components/motion";
import { config } from "@/lib/config";

const goal = config.minSavingsForLoan;

const steps = [
  { t: "Open an account", d: "Sign up with your email and phone. It takes a minute." },
  { t: "Transfer and upload your receipt", d: "Send money to our account, then upload the receipt and press “I have transferred”." },
  { t: "We verify your deposit", d: "A person checks every receipt before your balance changes." },
  { t: "Apply for your loan", d: `Once you have ${"₦" + goal.toLocaleString()} verified, add a guarantor, a passport photo and a quick selfie.` },
];

export default function Home() {
  return (
    <div className="overflow-x-clip">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link href="/login" className="btn-ghost">Sign in</Link>
          <Link href="/register" className="btn hidden !py-2 sm:inline-flex">Open an account</Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-10 lg:grid-cols-[1.1fr_0.9fr] lg:pt-16">
        <div>
          <p className="glass mb-6 inline-flex items-center gap-2 !rounded-full px-3.5 py-1.5 text-sm text-slate-700">
            <Sparkles size={15} className="text-brand-500" /> Savings first. Loans when you qualify.
          </p>
          <h1 className="text-5xl font-extrabold leading-[1.02] sm:text-6xl lg:text-7xl">
            Save <span className="gradient-text">{"₦" + goal.toLocaleString()}</span>.
            <br />
            Unlock your loan.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
            Transfer to our account, upload your receipt, and watch your balance grow once it&apos;s verified. Reach the goal and you can apply for a loan with a guarantor.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/register" className="btn !px-7 !py-3.5 text-base">Open an account</Link>
            <Link href="/login" className="btn-ghost !px-6 !py-3.5 text-base">Sign in</Link>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
            {["Every deposit checked by a person", "Two-step login available", "Your documents stay private"].map((t) => (
              <li key={t} className="flex items-center gap-2"><CheckCircle2 size={16} className="text-brand-500" />{t}</li>
            ))}
          </ul>
        </div>

        {/* Goal card: the one memorable moment */}
        <div className="relative mx-auto w-full max-w-md">
          <div className="glass relative px-8 pb-14 pt-16">
            <p className="text-center text-sm font-semibold text-slate-600">Your loan goal</p>
            <div className="mt-4 flex justify-center">
              <GoalRing
                value={38500}
                goal={goal}
                size={230}
                label={<CountUp value={38500} prefix="₦" className="font-display text-3xl font-extrabold text-slate-900" />}
                sub={`of ${"₦" + goal.toLocaleString()}`}
              />
            </div>
            <p className="mt-5 text-center text-sm text-slate-600">
              <span className="font-semibold text-brand-500">₦11,500</span> to go. Then you can apply.
            </p>
          </div>
          <Float className="absolute -left-6 -top-5 sm:-left-12" delay={0.2}>
            <div className="glass flex items-center gap-3 !rounded-2xl px-4 py-3 text-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500/20 text-brand-500"><CheckCircle2 size={18} /></span>
              <div><p className="font-semibold text-slate-900">Deposit verified</p><p className="text-xs text-slate-500">+₦10,000</p></div>
            </div>
          </Float>
          <Float className="absolute -bottom-6 -right-3 sm:-right-10" delay={1.4} y={12}>
            <div className="glass flex items-center gap-3 !rounded-2xl px-4 py-3 text-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500/15 text-brand-500"><LockKeyhole size={18} /></span>
              <div><p className="font-semibold text-slate-900">Loan unlocks at</p><p className="text-xs text-slate-500">{"₦" + goal.toLocaleString()}</p></div>
            </div>
          </Float>
        </div>
      </section>

      {/* How it works: a real sequence, so numbered */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <Reveal>
          <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">From first transfer to approved loan in four steps</h2>
        </Reveal>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <Reveal key={s.t} delay={i * 0.08}>
              <div className="glass h-full p-6 transition duration-300 hover:-translate-y-1 hover:bg-white/10">
                <span className="gradient-text font-display text-4xl font-extrabold">{i + 1}</span>
                <h3 className="mt-3 text-lg font-bold">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Trust: bento, different sizes */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <Reveal><h2 className="max-w-2xl text-3xl font-bold sm:text-4xl">Your money and your documents are handled with care</h2></Reveal>
        <div className="mt-10 grid gap-4 md:grid-cols-3 md:grid-rows-2">
          <Reveal className="md:col-span-2">
            <div className="glass flex h-full flex-col justify-between gap-6 p-7 sm:flex-row sm:items-center">
              <div>
                <ShieldCheck className="text-brand-500" size={28} />
                <h3 className="mt-3 text-xl font-bold">Nothing is credited until a person checks it</h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">Our team confirms each transfer against the receipt you upload. If something is off, you get the reason on your dashboard.</p>
              </div>
              <div className="shrink-0 rounded-2xl bg-white/5 px-6 py-5 text-center">
                <CountUp value={100} className="font-display text-5xl font-extrabold text-slate-900" /><span className="font-display text-3xl font-bold text-brand-500">%</span>
                <p className="mt-1 text-xs text-slate-500">of deposits reviewed</p>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="glass h-full p-7">
              <Fingerprint className="text-brand-500" size={28} />
              <h3 className="mt-3 text-lg font-bold">Two-step login</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">Add an authenticator app to your account. It&apos;s required for our admins.</p>
            </div>
          </Reveal>
          <Reveal delay={0.12}>
            <div className="glass h-full p-7">
              <ScanFace className="text-brand-500" size={28} />
              <h3 className="mt-3 text-lg font-bold">Face match on loans</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">Your live selfie is compared with your passport photo before an application is sent.</p>
            </div>
          </Reveal>
          <Reveal className="md:col-span-2" delay={0.16}>
            <div className="glass h-full p-7">
              <LockKeyhole className="text-brand-500" size={28} />
              <h3 className="mt-3 text-xl font-bold">Private by default</h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">Receipts and photos are never public links. Only you and our verification team can open them, and every admin action is recorded in an audit log.</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-4xl px-4 py-20">
        <Reveal>
          <div className="glass relative overflow-hidden p-10 text-center sm:p-14">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-500/30 blur-3xl" />
            <h2 className="relative text-3xl font-bold sm:text-4xl">Start with your first deposit today</h2>
            <p className="relative mx-auto mt-4 max-w-lg text-slate-600">Create your account, make a transfer, and you&apos;re on your way to your first loan.</p>
            <Link href="/register" className="btn relative mt-8 !px-8 !py-3.5 text-base">Open an account</Link>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-white/10 py-8 text-center text-sm text-slate-500">
        <Logo /> <p className="mt-3">© {new Date().getFullYear()} Kratoss Vault. Savings and loans for Nigeria.</p>
        <p className="mt-2"><Link href="/privacy" className="underline hover:text-slate-900">Privacy notice</Link></p>
      </footer>
    </div>
  );
}
