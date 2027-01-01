import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { naira } from "@/lib/config";
import { fail, handler, json, limited } from "@/lib/http";
import { fromKobo, summarise, toKobo } from "@/lib/repayment";
import { requireApiUser } from "@/lib/session";
import { saveUpload, UploadError } from "@/lib/storage";

const amount = z.coerce.number().min(100, "Minimum payment is ₦100").max(100_000_000).multipleOf(0.01);

// Customer: "I have paid". Nothing changes on the loan until an admin verifies the receipt.
export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  handler(async (r) => {
    const route = await params;
    const user = await requireApiUser();
    const rl = await limited(r, "repay", 10, 60 * 60_000, user.id);
    if (rl) return rl;

    const loan = await db.loanApplication.findFirst({
      where: { id: route.id, userId: user.id, disbursedAt: { not: null } },
      include: { installments: true, repayments: true },
    });
    if (!loan) return fail("Loan not found", 404);
    const s = summarise(loan);
    const room = s.outstanding - s.pending;
    if (room <= 0) return fail(s.outstanding === 0 ? "This loan is already fully repaid" : "Your pending payments already cover this loan", 409);

    const form = await r.formData();
    const amt = amount.parse(form.get("amount"));
    if (toKobo(amt) > room) return fail(`That is more than you owe. The most you can submit now is ${naira(fromKobo(room))}`, 422);
    const reference = z.string().trim().max(80).optional().parse(form.get("reference") || undefined);
    const file = form.get("receipt");
    if (!(file instanceof File)) return fail("Please upload your payment receipt", 422);

    let saved;
    try {
      saved = await saveUpload(file);
    } catch (e) {
      if (e instanceof UploadError) return fail(e.message, 422);
      throw e;
    }

    const rep = await db.$transaction(async (tx) => {
      await tx.document.create({ data: { userId: user.id, type: "RECEIPT", fileUrl: saved.key } });
      return tx.repayment.create({ data: { loanApplicationId: loan.id, userId: user.id, amount: amt, receiptUrl: saved.key, reference } });
    });
    await audit(r, user.id, "repayment.submitted", "Repayment", rep.id, { amount: amt });
    return json({ ok: true, id: rep.id }, 201);
  })(req);
