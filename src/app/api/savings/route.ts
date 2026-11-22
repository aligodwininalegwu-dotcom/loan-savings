import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { fail, handler, json, limited } from "@/lib/http";
import { requireApiUser } from "@/lib/session";
import { saveUpload, UploadError } from "@/lib/storage";

const amount = z.coerce.number().min(1000, "Minimum deposit is ₦1,000").max(100_000_000).multipleOf(0.01);

// "I have transferred": receipt + amount, stays PENDING until an admin verifies it.
export const POST = handler(async (req) => {
  const user = await requireApiUser();
  const rl = limited(req, "savings", 10, 60 * 60_000, user.id);
  if (rl) return rl;

  const form = await req.formData();
  const amt = amount.parse(form.get("amount"));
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

  const tx = await db.$transaction(async (t) => {
    await t.document.create({ data: { userId: user.id, type: "RECEIPT", fileUrl: saved.key } });
    return t.savingsTransaction.create({ data: { userId: user.id, amount: amt, receiptUrl: saved.key, reference } });
  });
  await audit(req, user.id, "savings.submitted", "SavingsTransaction", tx.id, { amount: amt });
  return json({ ok: true, id: tx.id }, 201);
});
