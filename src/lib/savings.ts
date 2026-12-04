import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { config } from "./config";
import { toKobo } from "./repayment";

type Client = Prisma.TransactionClient | typeof db;

/**
 * Where a customer's savings stand, in kobo.
 *  held      = withdrawal requests waiting to be paid
 *  locked    = the loan minimum, which must stay put while a loan application or loan is open
 *  available = what they can ask to withdraw now
 */
export async function savingsPosition(userId: string, client: Client = db) {
  const [account, pending, openLoan] = await Promise.all([
    client.savingsAccount.findUnique({ where: { userId } }),
    client.withdrawal.aggregate({ where: { userId, status: "PENDING" }, _sum: { amount: true } }),
    client.loanApplication.count({ where: { userId, OR: [{ status: "PENDING" }, { status: "APPROVED", closedAt: null }] } }),
  ]);
  const balance = account ? toKobo(account.balance) : 0;
  const held = pending._sum.amount ? toKobo(pending._sum.amount) : 0;
  const free = Math.max(0, balance - held);
  const locked = openLoan ? Math.min(free, toKobo(config.minSavingsForLoan)) : 0;
  return { balance, held, locked, available: free - locked, hasOpenLoan: openLoan > 0 };
}

/**
 * Locks the customer's savings row until the transaction ends, so two requests (two withdrawals,
 * or a withdrawal and a loan application) can't both count the same money.
 */
export async function lockSavings(tx: Prisma.TransactionClient, userId: string) {
  await tx.savingsAccount.upsert({ where: { userId }, update: { updatedAt: new Date() }, create: { userId } });
}
