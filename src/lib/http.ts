import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { rateLimit } from "./ratelimit";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export function clientInfo(req: Request) {
  return {
    ip: req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown",
    userAgent: req.headers.get("user-agent") ?? undefined,
  };
}

/** Returns a 429 response if over the limit, otherwise null. */
export async function limited(req: Request, bucket: string, limit: number, windowMs: number, extra = "") {
  const r = await rateLimit(`${bucket}:${clientInfo(req).ip}:${extra}`, limit, windowMs);
  return r.ok ? null : NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429, headers: { "Retry-After": String(r.retryAfter) } });
}

/** Wrap a handler: converts validation + unexpected errors to safe JSON. */
export function handler(fn: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    try {
      return await fn(req);
    } catch (e) {
      if (e instanceof ZodError) return fail(e.issues[0]?.message ?? "Invalid input", 422);
      if (e instanceof Response) return e;
      console.error("[api error]", e);
      return fail("Something went wrong", 500);
    }
  };
}
