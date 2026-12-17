import { NextResponse, type NextRequest } from "next/server";
import { cookieOptions } from "@/lib/auth/admin";
import { authEnv } from "@/lib/auth/env";
import {
  OAUTH_COOKIE,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  isAllowedAdmin,
  signSession,
  verifyHandshake,
} from "@/lib/auth/tokens";
import { exchangeCode, verifyIdToken } from "@/lib/auth/vercel";

/** Finishes "Sign in with Vercel": checks state, exchanges the code, verifies the ID token, checks the allowlist. */
export async function GET(request: NextRequest) {
  const env = authEnv();
  const origin = env.ok && env.baseUrl ? env.baseUrl : request.nextUrl.origin;

  const redirectTo = (path: string, session?: string) => {
    const response = NextResponse.redirect(new URL(path, origin));
    response.headers.set("cache-control", "no-store");
    // The handshake cookie is single-use.
    response.cookies.set(OAUTH_COOKIE, "", { ...cookieOptions(0, "/api/auth"), maxAge: 0 });
    if (session) response.cookies.set(SESSION_COOKIE, session, cookieOptions(SESSION_MAX_AGE_SECONDS));
    return response;
  };

  if (!env.ok) return redirectTo("/login?error=not-configured");

  const params = request.nextUrl.searchParams;
  const providerError = params.get("error");
  if (providerError) {
    // e.g. access_denied (user cancelled) or invalid_scope (a scope isn't enabled on the Vercel app).
    const code = /^[a-z_]{3,40}$/.test(providerError) ? providerError : "unknown";
    return redirectTo(code === "access_denied" ? "/login?error=denied" : `/login?error=provider&code=${code}`);
  }

  const code = params.get("code");
  const state = params.get("state");
  const handshakeCookie = request.cookies.get(OAUTH_COOKIE)?.value;
  const handshake = handshakeCookie ? await verifyHandshake(env.sessionSecret, handshakeCookie) : null;
  if (!code || !state || !handshake || handshake.state !== state) {
    return redirectTo("/login?error=state");
  }

  let identity;
  try {
    const idToken = await exchangeCode({
      clientId: env.clientId,
      clientSecret: env.clientSecret,
      code,
      verifier: handshake.verifier,
      redirectUri: new URL("/api/auth/callback", origin).toString(),
    });
    identity = await verifyIdToken(idToken, { clientId: env.clientId, nonce: handshake.nonce });
  } catch (error) {
    // Never log tokens or secrets - only the reason.
    console.error("[auth] Sign in with Vercel failed:", error instanceof Error ? error.message : error);
    return redirectTo("/login?error=exchange");
  }

  if (!isAllowedAdmin(identity.sub, env.adminIds)) {
    // Authenticated with Vercel, but not an admin of this app: no session is issued.
    // Show them their own id so the owner can add it to ADMIN_USER_IDS.
    return redirectTo(`/login?error=forbidden&uid=${encodeURIComponent(identity.sub)}`);
  }

  return redirectTo("/admin", await signSession(env.sessionSecret, identity));
}
