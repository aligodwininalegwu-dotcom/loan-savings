import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { fail, handler, json, limited } from "@/lib/http";
import { hashPassword, passwordSchema } from "@/lib/password";
import { PRIVACY_VERSION } from "@/lib/privacy";
import { sendVerification } from "@/lib/verify-email";

const schema = z.object({
  acceptPrivacy: z.literal(true, { message: "Please agree to the Privacy Notice" }),
  email: z.string().trim().toLowerCase().email().max(254),
  password: passwordSchema,
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  phone: z.string().trim().regex(/^(\+234|0)[789][01]\d{8}$/, "Enter a valid Nigerian phone number"),
});

export const POST = handler(async (req) => {
  const rl = await limited(req, "register", 5, 60 * 60_000);
  if (rl) return rl;
  const d = schema.parse(await req.json());

  if (await db.user.findUnique({ where: { email: d.email } })) return fail("An account with this email already exists", 409);

  const user = await db.user.create({
    data: {
      email: d.email,
      passwordHash: await hashPassword(d.password),
      firstName: d.firstName,
      lastName: d.lastName,
      phone: d.phone,
      privacyVersion: PRIVACY_VERSION,
      privacyAcceptedAt: new Date(),
      savingsAccount: { create: {} },
    },
  });
  await audit(req, user.id, "auth.register", "User", user.id, { privacyVersion: PRIVACY_VERSION });
  await sendVerification(user.id, user.email);
  return json({ ok: true }, 201);
});
