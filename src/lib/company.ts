import { db } from "./db";
import { config } from "./config";

export type CompanyAccountDetails = { bankName: string; accountName: string; accountNumber: string };

/** The account customers pay into: what the admin saved in the app, or the environment settings until they have. */
export async function getCompanyAccount(): Promise<CompanyAccountDetails> {
  const saved = await db.companyAccount.findUnique({ where: { id: "main" } });
  return saved ? { bankName: saved.bankName, accountName: saved.accountName, accountNumber: saved.accountNumber } : config.company;
}
