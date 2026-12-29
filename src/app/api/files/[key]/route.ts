import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { readUpload } from "@/lib/storage";

// Private files: only the owner or an admin (with 2FA done) can fetch.
export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
    const route = await params;
  const s = await getSession();
  if (!s || (s.user.twoFactorEnabled && !s.twoFactorPassed)) return new NextResponse("Unauthorized", { status: 401 });
  const key = route.key;

  if (s.user.role !== "ADMIN") {
    const own =
      (await db.document.findFirst({ where: { fileUrl: key, userId: s.userId }, select: { id: true } })) ??
      (await db.facialVerification.findFirst({
        where: { userId: s.userId, OR: [{ passportImageUrl: key }, { selfieImageUrl: key }] },
        select: { id: true },
      }));
    if (!own) return new NextResponse("Not found", { status: 404 });
  }
  const f = await readUpload(key);
  if (!f) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(new Uint8Array(f.buffer), {
    headers: { "Content-Type": f.mime, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Disposition": "inline" },
  });
}
