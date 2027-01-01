import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { config } from "@/lib/config";
import { compareFaces } from "@/lib/face";
import { fail, handler, json, limited } from "@/lib/http";
import { PRIVACY_VERSION } from "@/lib/privacy";
import { toKobo } from "@/lib/repayment";
import { lockSavings, savingsPosition } from "@/lib/savings";
import { requireApiUser } from "@/lib/session";
import { saveUpload, UploadError } from "@/lib/storage";

const phone = z.string().trim().regex(/^(\+234|0)[789][01]\d{8}$/, "Enter a valid Nigerian phone number");

const schema = z.object({
  consentFace: z.literal(true, { message: "Please agree to the face check" }),
  consentGuarantors: z.literal(true, { message: "Please confirm your sureties agreed" }),
  amountRequested: z.coerce.number().min(10_000).max(50_000_000),
  purpose: z.string().trim().min(5).max(500),
  address: z.string().trim().min(5).max(300),
  occupation: z.string().trim().min(2).max(100),
  monthlyIncome: z.coerce.number().min(0).max(1_000_000_000),
  dateOfBirth: z.coerce.date().refine((d) => Date.now() - d.getTime() > 18 * 365.25 * 86400_000, "You must be at least 18"),
  guarantors: z
    .array(
      z.object({
        fullName: z.string().trim().min(2).max(100),
        phone,
        email: z.string().trim().email().optional().or(z.literal("")),
        relationship: z.string().trim().min(2).max(60),
        address: z.string().trim().min(5).max(300),
      }),
    )
    .min(1, "At least one surety is required")
    .max(3),
});

export const maxDuration = 60; // the first face check after a quiet spell loads the models

export const POST = handler(async (req) => {
  const user = await requireApiUser();
  const rl = await limited(req, "loan", 5, 60 * 60_000, user.id);
  if (rl) return rl;

  // Eligibility is checked on the server; the UI check is only a convenience.
  const position = await savingsPosition(user.id);
  const short = (p: { balance: number; held: number }) => p.balance - p.held < toKobo(config.minSavingsForLoan);
  if (short(position))
    return fail(`You need a verified savings balance of at least ₦${config.minSavingsForLoan.toLocaleString()} to apply`, 403);
  if (await db.loanApplication.findFirst({ where: { userId: user.id, status: "PENDING" } }))
    return fail("You already have a pending loan application", 409);
  if (await db.loanApplication.findFirst({ where: { userId: user.id, status: "APPROVED", closedAt: null } }))
    return fail("You can apply again once your current loan is fully repaid", 409);

  const form = await req.formData();
  let data;
  try {
    data = schema.parse(JSON.parse(String(form.get("data") ?? "{}")));
  } catch (e) {
    if (e instanceof SyntaxError) return fail("Invalid form data", 422);
    throw e;
  }
  const passportFile = form.get("passport");
  const selfieFile = form.get("selfie");
  if (!(passportFile instanceof File) || !(selfieFile instanceof File)) return fail("Passport photo and live selfie are both required", 422);

  let passport, selfie;
  try {
    passport = await saveUpload(passportFile, { imagesOnly: true });
    selfie = await saveUpload(selfieFile, { imagesOnly: true });
  } catch (e) {
    if (e instanceof UploadError) return fail(e.message, 422);
    throw e;
  }

  const face = await compareFaces(passport.buffer, selfie.buffer);
  if (!face.passed) {
    // Don't keep photos from a rejected attempt.
    await db.storedFile.deleteMany({ where: { key: { in: [passport.key, selfie.key] } } });
    await audit(req, user.id, "loan.face_failed", "User", user.id, { score: face.score, provider: face.provider });
    return fail(face.reason ?? "Your selfie does not match your passport photo. Please retake it in good light.", 422);
  }

  const loan = await db.$transaction(async (tx) => {
    // Re-check with the savings row locked: a withdrawal or second application may have arrived meanwhile.
    await lockSavings(tx, user.id);
    const now = await savingsPosition(user.id, tx);
    if (short(now) || now.hasOpenLoan) throw fail("Your savings or loan status changed. Refresh the page and try again.", 409);
    const l = await tx.loanApplication.create({
      data: {
        userId: user.id,
        consentAt: new Date(),
        consentVersion: PRIVACY_VERSION,
        amountRequested: data.amountRequested,
        purpose: data.purpose,
        address: data.address,
        occupation: data.occupation,
        monthlyIncome: data.monthlyIncome,
        dateOfBirth: data.dateOfBirth,
        guarantors: { create: data.guarantors.map((g) => ({ ...g, email: g.email || null })) },
      },
    });
    await tx.document.createMany({
      data: [
        { userId: user.id, type: "PASSPORT", fileUrl: passport.key },
        { userId: user.id, type: "SELFIE", fileUrl: selfie.key },
      ],
    });
    await tx.facialVerification.create({
      data: {
        userId: user.id,
        loanApplicationId: l.id,
        passportImageUrl: passport.key,
        selfieImageUrl: selfie.key,
        matchScore: face.score,
        provider: face.provider,
        status: "PASSED",
      },
    });
    return l;
  }, { timeout: 20_000 });
  await audit(req, user.id, "loan.submitted", "LoanApplication", loan.id, { amount: data.amountRequested });
  return json({ ok: true, id: loan.id }, 201);
});
