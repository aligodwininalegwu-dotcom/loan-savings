export const config = {
  appUrl: process.env.APP_URL ?? "http://localhost:3000",
  minSavingsForLoan: Number(process.env.MIN_SAVINGS_FOR_LOAN ?? 50000),
  company: {
    bankName: process.env.COMPANY_BANK_NAME ?? "Your Bank",
    accountName: process.env.COMPANY_ACCOUNT_NAME ?? "Your Company Ltd",
    accountNumber: process.env.COMPANY_ACCOUNT_NUMBER ?? "0000000000",
  },
  /** Public address customers write to about their personal data. */
  contactEmail: process.env.COMPANY_CONTACT_EMAIL?.trim() || "jembeaondolumunjoel@gmail.com",
  lockout: { maxAttempts: 5, minutes: 15 },
  sessionDays: 7,
  resetTokenMinutes: 30,
  faceThreshold: Number(process.env.FACE_MATCH_THRESHOLD ?? 90),
  faceMaxDistance: Number(process.env.FACE_LOCAL_MAX_DISTANCE || 0.55),
};

export const naira = (n: number | string | { toString(): string }) =>
  "₦" + Number(n.toString()).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
