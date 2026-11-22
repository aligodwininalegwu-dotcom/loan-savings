import { NextResponse, type NextRequest } from "next/server";

// Cheap first gate: no session cookie -> login. Real validation (DB session, 2FA, role) happens in requireUser/requireApiUser.
export function middleware(req: NextRequest) {
  if (!req.cookies.has("ls_session")) return NextResponse.redirect(new URL("/login", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*", "/admin/:path*", "/account/:path*"] };
