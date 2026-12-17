// "Sign in with Vercel" - OAuth 2.0 authorization-code flow with PKCE (S256).
// Endpoints/claims confirmed against Vercel's docs and
// https://vercel.com/.well-known/openid-configuration.
//
// We authenticate the user from the signed ID token (verified against Vercel's
// JWKS: signature, issuer, audience, expiry, nonce), so the userinfo endpoint is
// not needed.

import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

export const VERCEL_ISSUER = "https://vercel.com";
export const AUTHORIZE_URL = "https://vercel.com/oauth/authorize";
export const TOKEN_URL = "https://api.vercel.com/login/oauth/token";
export const JWKS_URL = "https://vercel.com/.well-known/jwks";
// `openid` is required for an ID token; `profile` gives the display name/username. We never need the email.
export const SCOPES = "openid profile";

const base64url = (buf: Buffer) => buf.toString("base64url");

export function randomToken(bytes = 32): string {
  return base64url(randomBytes(bytes));
}

/** PKCE code_challenge (S256) for a code_verifier. */
export function pkceChallenge(verifier: string): string {
  return base64url(createHash("sha256").update(verifier).digest());
}

export function buildAuthorizeUrl(p: {
  clientId: string;
  redirectUri: string;
  state: string;
  nonce: string;
  verifier: string;
}): string {
  const url = new URL(AUTHORIZE_URL);
  url.search = new URLSearchParams({
    client_id: p.clientId,
    redirect_uri: p.redirectUri,
    response_type: "code",
    scope: SCOPES,
    state: p.state,
    nonce: p.nonce,
    code_challenge: pkceChallenge(p.verifier),
    code_challenge_method: "S256",
  }).toString();
  return url.toString();
}

/** Trades the authorization code for tokens (client_secret_post). Returns the raw ID token. */
export async function exchangeCode(p: {
  clientId: string;
  clientSecret: string;
  code: string;
  verifier: string;
  redirectUri: string;
  fetchImpl?: typeof fetch;
}): Promise<string> {
  const res = await (p.fetchImpl ?? fetch)(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: p.clientId,
      client_secret: p.clientSecret,
      code: p.code,
      code_verifier: p.verifier,
      redirect_uri: p.redirectUri,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Token endpoint responded ${res.status}`);
  const json = (await res.json()) as { id_token?: unknown };
  if (typeof json.id_token !== "string" || !json.id_token) throw new Error("Token response had no id_token");
  return json.id_token;
}

let remoteKeys: JWTVerifyGetKey | undefined;
const defaultKeys: JWTVerifyGetKey = (header, token) => {
  remoteKeys ??= createRemoteJWKSet(new URL(JWKS_URL));
  return remoteKeys(header, token);
};

export type VercelIdentity = { sub: string; name: string | null; username: string | null };

/** Verifies the ID token and returns who signed in. Throws if anything is off. */
export async function verifyIdToken(
  idToken: string,
  p: { clientId: string; nonce: string; keys?: JWTVerifyGetKey; issuer?: string },
): Promise<VercelIdentity> {
  const { payload } = await jwtVerify(idToken, p.keys ?? defaultKeys, {
    issuer: p.issuer ?? VERCEL_ISSUER,
    audience: p.clientId,
    algorithms: ["RS256"],
  });
  if (payload.nonce !== p.nonce) throw new Error("ID token nonce mismatch");
  if (typeof payload.sub !== "string" || !payload.sub) throw new Error("ID token has no subject");
  return {
    sub: payload.sub,
    name: typeof payload.name === "string" ? payload.name : null,
    username: typeof payload.preferred_username === "string" ? payload.preferred_username : null,
  };
}
