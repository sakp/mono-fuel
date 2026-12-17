import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions } from "@/lib/auth/admin";
import { authEnv } from "@/lib/auth/env";
import { OAUTH_COOKIE, OAUTH_MAX_AGE_SECONDS, signHandshake } from "@/lib/auth/tokens";
import { buildAuthorizeUrl, randomToken } from "@/lib/auth/vercel";

/** Starts "Sign in with Vercel": stores state/nonce/PKCE verifier in a short-lived cookie, then redirects. */
export async function GET(request: NextRequest) {
  const env = authEnv();
  if (!env.ok) {
    return NextResponse.redirect(new URL("/login?error=not-configured", request.nextUrl.origin));
  }

  const state = randomToken();
  const nonce = randomToken();
  const verifier = randomToken(48);
  const origin = env.baseUrl ?? request.nextUrl.origin;

  const response = NextResponse.redirect(
    buildAuthorizeUrl({
      clientId: env.clientId,
      redirectUri: new URL("/api/auth/callback", origin).toString(),
      state,
      nonce,
      verifier,
    }),
  );
  response.cookies.set(
    OAUTH_COOKIE,
    await signHandshake(env.sessionSecret, { state, nonce, verifier }),
    cookieOptions(OAUTH_MAX_AGE_SECONDS, "/api/auth"),
  );
  response.headers.set("cache-control", "no-store");
  return response;
}
