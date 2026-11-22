import { Prisma } from "@prisma/client";
import { db } from "./db";
import { clientInfo } from "./http";

export async function audit(
  req: Request | null,
  userId: string | null,
  action: string,
  entityType?: string,
  entityId?: string,
  metadata?: Prisma.InputJsonValue,
) {
  const c = req ? clientInfo(req) : { ip: undefined, userAgent: undefined };
  try {
    await db.auditLog.create({
      data: { userId, action, entityType, entityId, ipAddress: c.ip, userAgent: c.userAgent, metadata },
    });
  } catch (e) {
    console.error("[audit failed]", e);
  }
}
