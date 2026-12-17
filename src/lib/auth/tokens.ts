// Signed-cookie helpers (HS256 JWTs via `jose`). Pure functions that take the
// secret as an argument, so they are unit-testable without Next.js.
//
// Two token kinds share one secret, so each carries a different `aud`:
// a login-handshake token must never be accepted as a session, or vice versa.

import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "fuel_session";
export const OAUTH_COOKIE = "fuel_oauth";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const OAUTH_MAX_AGE_SECONDS = 60 * 10; // 10 minutes

const ISSUER = "mono-fuel";
const AUD_SESSION = "fuel-session";
const AUD_OAUTH = "fuel-oauth-handshake";

export type SessionClaims = {
  /** Vercel user id (the OIDC `sub`). */
  sub: string;
  name: string | null;
  username: string | null;
};

export type HandshakeClaims = { state: string; nonce: string; verifier: string };

const key = (secret: string) => new TextEncoder().encode(secret);

export async function signSession(secret: string, claims: SessionClaims): Promise<string> {
  return new SignJWT({ name: claims.name, username: claims.username })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuer(ISSUER)
    .setAudience(AUD_SESSION)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(key(secret));
}

export async function verifySession(secret: string, token: string): Promise<SessionClaims | null> {
  try {
    const { payload } = await jwtVerify(token, key(secret), {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUD_SESSION,
    });
    if (typeof payload.sub !== "string" || !payload.sub) return null;
    return {
      sub: payload.sub,
      name: typeof payload.name === "string" ? payload.name : null,
      username: typeof payload.username === "string" ? payload.username : null,
    };
  } catch {
    return null;
  }
}

export async function signHandshake(secret: string, claims: HandshakeClaims): Promise<string> {
  return new SignJWT({ ...claims })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(AUD_OAUTH)
    .setIssuedAt()
    .setExpirationTime(`${OAUTH_MAX_AGE_SECONDS}s`)
    .sign(key(secret));
}

export async function verifyHandshake(secret: string, token: string): Promise<HandshakeClaims | null> {
  try {
    const { payload } = await jwtVerify(token, key(secret), {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUD_OAUTH,
    });
    const { state, nonce, verifier } = payload;
    if (typeof state !== "string" || typeof nonce !== "string" || typeof verifier !== "string") return null;
    return { state, nonce, verifier };
  } catch {
    return null;
  }
}

/** Only the exact Vercel user ids listed in the allowlist may administer. */
export function isAllowedAdmin(sub: string, allowlist: readonly string[]): boolean {
  return sub.length > 0 && allowlist.length > 0 && allowlist.includes(sub);
}

export function parseAllowlist(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}
