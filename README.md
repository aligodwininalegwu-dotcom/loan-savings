# Kratoss Vault: Savings & Loans (Nigeria, ₦)

Next.js 14 (App Router) + TypeScript + Prisma + PostgreSQL. One app: UI and API routes together.

## What it does
- **Savings**: user sees the company account, transfers, uploads a receipt, presses "I have transferred". Balance changes only when an admin verifies.
- **Loans**: need verified savings ≥ ₦50,000 (`MIN_SAVINGS_FOR_LOAN`), personal details, 1–3 sureties, passport photo, and a live selfie that must match the passport.
- **Repayments**: after approval the admin sends the money from their bank, then records the payout with a flat interest %, number of payments and weekly/monthly frequency. Customers see the schedule, pay and upload receipts; verified payments fill the oldest installments first. The admin can also record cash or transfer payments directly, and reverse one typed in by mistake (kept in the audit trail). No new loan until the current one is cleared. The app moves no money.
- **Withdrawals**: customers ask for savings back (password required); the admin sends the money from their bank and marks it sent, or rejects it. While a loan application or loan is open, the loan minimum stays locked.
- **Privacy**: `/privacy` notice; consent required at sign-up (existing customers are asked on next visit) and on each loan application (face check, sureties' permission). Set `COMPANY_CONTACT_EMAIL`. Bump `PRIVACY_VERSION` in `src/lib/privacy.ts` when the notice changes. Have a lawyer review it.
- **Company account**: the admin sets the pay-in account at `/admin/company` (password + 2FA code, audit logged, admins emailed). It overrides the `COMPANY_*` environment values, which are only the starting default.
- **Notifications**: a bell in the header (in-app, checked every 30 seconds) plus email. Customers are told only about their own deposits and withdrawals; admins about everyone's. Code in `src/lib/notify.ts`.
- **Savings reminders**: customers with no verified or pending deposit get one email (and bell notice) a week, with an unsubscribe link. `vercel.json` runs `/api/cron/savings-reminder` daily at 09:00 UTC; optional `CRON_SECRET` locks it to Vercel.
- **Admin**: verify/reject deposits, approve/reject loans (sees passport, selfie, match score, sureties), activate/deactivate users, history, audit log, summary totals.

## Security built in
| Area | Implementation |
|---|---|
| Passwords | Argon2id; policy: 8+ chars, upper, lower, number, symbol |
| Login | Generic errors, constant-ish timing, lock 15 min after 5 failures, rate limit per IP |
| Sessions | Random token in httpOnly + SameSite=Lax (+Secure in prod) cookie; only its SHA-256 is stored in DB, so sessions are revocable |
| Reset | 32-byte token, stored hashed, 30 min expiry, single use (atomic), all sessions revoked on success, same response whether email exists |
| 2FA (TOTP) | Fully working: QR setup, confirm code, 8 one-time backup codes (hashed), secret encrypted with AES-256-GCM. **Mandatory for admins** (blocked from `/admin` and admin APIs until enabled), optional for users |
| Uploads | Stored privately in Postgres (not public), type checked by file signature (not name), 4MB cap, random names, served only to owner/admin via `/api/files/[key]` |
| Money | Admin decisions run in DB transactions with a `PENDING` guard, so no double-crediting |
| Headers | CSP, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy |
| Audit | Auth events, deposits, loans, admin actions with IP + user agent |

## Run it locally
1. Install Node 20+ and get a Postgres database (free: neon.tech; copy both the pooled and direct strings).
2. `cp .env.example .env` and fill in `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `ENCRYPTION_KEY` (command is in the file), bank details, admin email/password.
3. ```bash
   npm install
   npx prisma migrate dev --name init
   npm run db:seed
   npm run dev
   ```
4. Open http://localhost:3000. Log in as the seeded admin, you'll be sent to set up 2FA first.

Password-reset emails: set `SMTP_USER` + `SMTP_PASS` (a Gmail address and a Google app password) or `RESEND_API_KEY` (verified domain). With neither, they print to the terminal in development and are not sent in production.

## Backups
`npm run backup` (or double-click `Backup Kratos Vault.cmd`) writes an encrypted copy of the database to `<your user folder>/KratosVaultBackups` and keeps the newest 30. If `BACKUP_COPY_DIR` is set in `.env`, the same files are also copied there. It retries 5 times, logs to `backup-log.txt`, and leaves a "backup FAILED" note beside the project folder if all fail. On the developer's PC a Windows task, "Kratos Vault daily backup", runs `scripts/backup-daily.cmd` at 13:00 (or when the PC is next on and signed in). It needs `BACKUP_KEY` in `.env`; store a copy of that key elsewhere. To recover: create an empty database, run `npx prisma migrate deploy` against it, set `RESTORE_DATABASE_URL`, then `npm run restore -- <file>`. 2FA secrets in a backup are encrypted with the site's `ENCRYPTION_KEY`; if that is lost, users must set up 2FA again.

## Facial verification
`src/lib/face.ts` is the single integration point.
- `FACE_PROVIDER=local` (default): free, self-hosted open-source matching (`src/lib/face-local.ts`). Photos never leave the server. Passes at face distance ≤ `FACE_LOCAL_MAX_DISTANCE` (0.55).
- `FACE_PROVIDER=mock` always passes (**development only**; production ignores it and uses `local`).
- `FACE_PROVIDER=rekognition`: run `npm i @aws-sdk/client-rekognition`, set `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`. Uses CompareFaces; passes at similarity ≥ `FACE_MATCH_THRESHOLD` (default 90).
- A webcam snapshot is not true liveness detection. For anti-spoofing, add AWS Face Liveness or FaceIO before calling `compareFaces`.

## Before going live (production checklist)
- Attempt limits are counted in the database (`src/lib/ratelimit.ts`), so all server instances share them. New customers must confirm their email before signing in.
- Uploads live in Postgres (fine for a start). For heavy volume, move `src/lib/storage.ts` to S3 or Cloudinary.
- Set a real email provider, `APP_URL` to your https domain, and a strong `ENCRYPTION_KEY`.
- Change the seeded admin password; back up your database.
- Get legal advice: lending/savings in Nigeria needs licensing (CBN/state money-lender rules) and NDPR data-protection compliance.

## Structure
```
prisma/            schema + seed
src/lib/           auth, crypto, totp, storage, face, audit, rate limit
src/app/api/       auth, 2fa, savings, loans, admin, files
src/app/(auth)/    login, register, forgot/reset password, 2FA login
src/app/dashboard/ user area     src/app/admin/ admin area
```
