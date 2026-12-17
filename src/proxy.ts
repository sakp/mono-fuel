import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/tokens";

// Optimistic check only: bounce visitors who have no session cookie before any
// admin UI is rendered. The REAL authorization (signature, expiry, allowlist)
// happens in `requireAdmin()` on every admin page and every server action.
export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
