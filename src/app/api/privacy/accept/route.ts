import { z } from "zod";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { handler, json } from "@/lib/http";
import { PRIVACY_VERSION } from "@/lib/privacy";
import { requireApiUser } from "@/lib/session";

const schema = z.object({ acceptPrivacy: z.literal(true, { message: "Tick the box to continue" }) });

export const POST = handler(async (req) => {
  const user = await requireApiUser();
  schema.parse(await req.json());
  await db.user.update({ where: { id: user.id }, data: { privacyVersion: PRIVACY_VERSION, privacyAcceptedAt: new Date() } });
  await audit(req, user.id, "privacy.accepted", "User", user.id, { version: PRIVACY_VERSION });
  return json({ ok: true });
});
