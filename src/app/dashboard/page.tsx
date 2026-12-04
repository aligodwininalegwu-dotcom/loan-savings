import Link from "next/link";
import { ArrowUpRight, Clock, FileClock, Wallet } from "lucide-react";
import { db } from "@/lib/db";
import { config, naira } from "@/lib/config";
import { requireUser } from "@/lib/session";
import { CountUp, GoalRing, Reveal } from "@/components/motion";
import { day } from "@/components/Schedule";
import { fromKobo, summarise } from "@/lib/repayment";
import { savingsPosition } from "@/lib/savings";

export default async function Dashboard() {
  const u = await requireUser();
  const [acct, txs, loans] = await Promise.all([
    db.savingsAccount.findUnique({ where: { userId: u.id } }),
    db.savingsTransaction.count({ where: { userId: u.id, status: "PENDING" } }),
    db.loanApplication.count({ where: { userId: u.id, status: "PENDING" } }),
  ]);
  const balance = Number(acct?.balance ?? 0);
  const goal = config.minSavingsForLoan;
  const position = await savingsPosition(u.id);
  const counting = fromKobo(position.balance - position.held); // money already asked back doesn't count
  const eligible = counting >= goal;
  const open = await db.loanApplication.findFirst({
    where: { userId: u.id, disbursedAt: { not: null }, closedAt: null },
    include: { installments: true, repayments: true },
  });
  const due = open ? summarise(open) : null;
  const hasLoan = (await db.loanApplication.count({ where: { userId: u.id, status: "APPROVED", closedAt: null } })) > 0;

  return (
    <div className="space-y-6">
      <Reveal>
        <h1 className="text-3xl font-bold sm:text-4xl">Hello, {u.firstName}</h1>
        <p className="mt-1 text-slate-600">Here&apos;s where your savings stand.</p>
      </Reveal>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Reveal>
          <div className="glass flex h-full flex-col items-center gap-8 p-7 sm:flex-row sm:p-9">
            <GoalRing
              value={balance}
              goal={goal}
              size={200}
              label={<CountUp value={Math.min(100, Math.round((balance / goal) * 100))} className="font-display text-4xl font-extrabold text-slate-900" />}
              sub="% of your goal"
            />
            <div className="text-center sm:text-left">
              <p className="text-sm font-semibold text-slate-600">Verified savings</p>
              <p className="font-display text-4xl font-extrabold text-slate-900">{naira(balance)}</p>
              {hasLoan ? (
                <>
                  <p className="mt-3 text-slate-600">You have a loan in progress. You can apply again once it&apos;s fully repaid.</p>
                  <Link href="/dashboard/loans" className="btn mt-5">View your loan <ArrowUpRight size={16} /></Link>
                </>
              ) : eligible ? (
                <>
                  <p className="mt-3 text-slate-600">You&apos;ve reached the goal. You can apply for a loan.</p>
                  <Link href="/dashboard/loans/apply" className="btn mt-5">Apply for a loan <ArrowUpRight size={16} /></Link>
                </>
              ) : (
                <>
                  <p className="mt-3 text-slate-600">
                    <span className="font-semibold text-brand-500">{naira(goal - counting)}</span> more to unlock loans.
                  </p>
                  <Link href="/dashboard/savings" className="btn mt-5">Add savings <ArrowUpRight size={16} /></Link>
                </>
              )}
            </div>
          </div>
        </Reveal>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
          <Reveal delay={0.08}>
            <div className="glass flex items-center gap-4 p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/15 text-brand-500"><Clock size={22} /></span>
              <div>
                <p className="text-sm text-slate-600">Deposits awaiting review</p>
                <p className="font-display text-3xl font-extrabold text-slate-900">{txs}</p>
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.14}>
            <div className="glass flex items-center gap-4 p-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/15 text-brand-500"><FileClock size={22} /></span>
              <div>
                <p className="text-sm text-slate-600">Loans awaiting review</p>
                <p className="font-display text-3xl font-extrabold text-slate-900">{loans}</p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      {due?.next && (
        <Reveal delay={0.08}>
          <Link href="/dashboard/loans" className="glass flex flex-wrap items-center justify-between gap-3 p-5 transition duration-300 hover:-translate-y-0.5 hover:bg-white/10">
            <span className="text-slate-900">
              {due.overdue ? (
                <><b className="text-coral-400">{naira(fromKobo(due.overdue))} overdue</b> on your loan</>
              ) : (
                <>Next loan payment <b>{naira(fromKobo(due.next.owing))}</b> due {day(due.next.dueDate)}</>
              )}
              <span className="block text-sm text-slate-500">{naira(fromKobo(due.outstanding))} left to repay</span>
            </span>
            <ArrowUpRight className="text-slate-500" size={18} />
          </Link>
        </Reveal>
      )}

      <Reveal delay={0.1}>
        <Link href="/dashboard/savings" className="glass flex items-center justify-between gap-4 p-5 transition duration-300 hover:-translate-y-0.5 hover:bg-white/10">
          <span className="flex items-center gap-3 font-semibold text-slate-900"><Wallet className="text-brand-500" size={20} /> Make a deposit or see your history</span>
          <ArrowUpRight className="text-slate-500" size={18} />
        </Link>
      </Reveal>
    </div>
  );
}
