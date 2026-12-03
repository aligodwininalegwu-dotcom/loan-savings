/**
 * Loan repayment maths. Everything is done in whole kobo so totals always add up exactly.
 * Interest is FLAT: a percentage of the amount lent, charged once for the whole term.
 */
export type Frequency = "WEEKLY" | "MONTHLY";

export const toKobo = (naira: number | string | { toString(): string }) => Math.round(Number(naira.toString()) * 100);
export const fromKobo = (kobo: number) => kobo / 100;

export const totalWithInterest = (principalKobo: number, percent: number) =>
  principalKobo + Math.round((principalKobo * percent) / 100);

/** Due dates are stored at midday UTC so they show as the same calendar day in Nigeria. */
function dueDate(start: Date, n: number, frequency: Frequency) {
  const y = start.getUTCFullYear(), m = start.getUTCMonth(), d = start.getUTCDate();
  if (frequency === "WEEKLY") return new Date(Date.UTC(y, m, d + 7 * n, 12));
  const lastDay = new Date(Date.UTC(y, m + n + 1, 0)).getUTCDate(); // 31 Jan + 1 month = end of Feb
  return new Date(Date.UTC(y, m + n, Math.min(d, lastDay), 12));
}

/** Equal installments; any leftover kobo go on the last one. */
export function buildSchedule(totalKobo: number, count: number, frequency: Frequency, paidOutOn: Date) {
  const base = Math.floor(totalKobo / count);
  return Array.from({ length: count }, (_, i) => ({
    number: i + 1,
    dueDate: dueDate(paidOutOn, i + 1, frequency),
    amountKobo: i === count - 1 ? totalKobo - base * (count - 1) : base,
  }));
}

/** Today's date in Nigeria as YYYY-MM-DD. */
export const lagosDay = (d: Date = new Date()) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });

type Loan = {
  totalRepayable: { toString(): string } | null;
  installments: { number: number; dueDate: Date; amount: { toString(): string } }[];
  repayments: { amount: { toString(): string }; status: string }[];
};

/** Works out where a paid-out loan stands. Verified payments fill the oldest installments first. */
export function summarise(loan: Loan, now: Date = new Date()) {
  const total = loan.totalRepayable ? toKobo(loan.totalRepayable) : 0;
  const sum = (s: string) => loan.repayments.filter((r) => r.status === s).reduce((t, r) => t + toKobo(r.amount), 0);
  const paid = sum("VERIFIED");
  const pending = sum("PENDING");
  const today = lagosDay(now);
  let left = paid;
  const rows = [...loan.installments]
    .sort((a, b) => a.number - b.number)
    .map((i) => {
      const amount = toKobo(i.amount);
      const covered = Math.min(amount, left);
      left -= covered;
      const owing = amount - covered;
      const status = owing === 0 ? "PAID" : lagosDay(i.dueDate) < today ? "OVERDUE" : covered > 0 ? "PART PAID" : "DUE";
      return { number: i.number, dueDate: i.dueDate, amount, owing, status };
    });
  return {
    total,
    paid,
    pending,
    outstanding: Math.max(0, total - paid),
    overdue: rows.filter((r) => r.status === "OVERDUE").reduce((t, r) => t + r.owing, 0),
    next: rows.find((r) => r.owing > 0),
    rows,
  };
}
