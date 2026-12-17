import { describe, expect, it } from "vitest";
import { SignJWT, exportJWK, generateKeyPair, createLocalJWKSet } from "jose";
import {
  isAllowedAdmin,
  parseAllowlist,
  signHandshake,
  signSession,
  verifyHandshake,
  verifySession,
} from "./tokens";
import { buildAuthorizeUrl, exchangeCode, pkceChallenge, verifyIdToken } from "./vercel";

const SECRET = "x".repeat(40);
const claims = { sub: "user_123", name: "Ada", username: "ada" };

describe("session cookie", () => {
  it("round-trips", async () => {
    const token = await signSession(SECRET, claims);
    expect(await verifySession(SECRET, token)).toEqual(claims);
  });

  it("rejects a different secret, tampering and garbage", async () => {
    const token = await signSession(SECRET, claims);
    expect(await verifySession("y".repeat(40), token)).toBeNull();
    const [h, p, s] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(p, "base64url").toString()), sub: "admin" })).toString("base64url");
    expect(await verifySession(SECRET, `${h}.${forged}.${s}`)).toBeNull();
    expect(await verifySession(SECRET, "not-a-jwt")).toBeNull();
  });

  it("a login-handshake token is NOT accepted as a session (and vice versa)", async () => {
    const handshake = await signHandshake(SECRET, { state: "s", nonce: "n", verifier: "v" });
    expect(await verifySession(SECRET, handshake)).toBeNull();
    const session = await signSession(SECRET, claims);
    expect(await verifyHandshake(SECRET, session)).toBeNull();
  });

  it("rejects an expired token and alg=none", async () => {
    const key = new TextEncoder().encode(SECRET);
    const expired = await new SignJWT({})
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("user_123")
      .setIssuer("mono-fuel")
      .setAudience("fuel-session")
      .setIssuedAt(Math.floor(Date.now() / 1000) - 1000)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 10)
      .sign(key);
    expect(await verifySession(SECRET, expired)).toBeNull();

    const none = `${Buffer.from('{"alg":"none"}').toString("base64url")}.${Buffer.from(
      JSON.stringify({ sub: "user_123", iss: "mono-fuel", aud: "fuel-session", exp: 9999999999 }),
    ).toString("base64url")}.`;
    expect(await verifySession(SECRET, none)).toBeNull();
  });
});

describe("allowlist", () => {
  it("is exact-match and fails closed when empty", () => {
    expect(isAllowedAdmin("a", ["a", "b"])).toBe(true);
    expect(isAllowedAdmin("c", ["a", "b"])).toBe(false);
    expect(isAllowedAdmin("a", [])).toBe(false);
    expect(isAllowedAdmin("", [""])).toBe(false); // an empty id is never an admin
  });
  it("parses comma/space/newline separated ids", () => {
    expect(parseAllowlist(" a,b  c\nd ,, ")).toEqual(["a", "b", "c", "d"]);
    expect(parseAllowlist(undefined)).toEqual([]);
  });
});

describe("PKCE + authorize URL", () => {
  it("matches the RFC 7636 appendix B test vector", () => {
    expect(pkceChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe(
      "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
    );
  });
  it("builds the documented authorize request", () => {
    const url = new URL(
      buildAuthorizeUrl({
        clientId: "cl_abc",
        redirectUri: "http://localhost:3000/api/auth/callback",
        state: "STATE",
        nonce: "NONCE",
        verifier: "VERIFIER",
      }),
    );
    expect(url.origin + url.pathname).toBe("https://vercel.com/oauth/authorize");
    const p = url.searchParams;
    expect(p.get("client_id")).toBe("cl_abc");
    expect(p.get("response_type")).toBe("code");
    expect(p.get("redirect_uri")).toBe("http://localhost:3000/api/auth/callback");
    expect(p.get("code_challenge_method")).toBe("S256");
    expect(p.get("code_challenge")).toBe(pkceChallenge("VERIFIER"));
    expect(p.get("state")).toBe("STATE");
    expect(p.get("nonce")).toBe("NONCE");
    expect(p.get("scope")).toBe("openid profile");
    expect(p.has("code_verifier")).toBe(false); // the verifier itself must never go in the URL
  });
});

describe("token exchange", () => {
  it("posts the documented form body to the token endpoint and returns the id_token", async () => {
    let seen: { url: string; body: URLSearchParams; method?: string } | undefined;
    const fakeFetch = (async (url: string, init: RequestInit) => {
      seen = { url, body: new URLSearchParams(init.body as URLSearchParams), method: init.method };
      return new Response(JSON.stringify({ access_token: "vca_x", id_token: "the.id.token" }), { status: 200 });
    }) as unknown as typeof fetch;

    const idToken = await exchangeCode({
      clientId: "cl_abc",
      clientSecret: "shh",
      code: "CODE",
      verifier: "VERIFIER",
      redirectUri: "https://example.com/api/auth/callback",
      fetchImpl: fakeFetch,
    });
    expect(idToken).toBe("the.id.token");
    expect(seen?.url).toBe("https://api.vercel.com/login/oauth/token");
    expect(seen?.method).toBe("POST");
    expect(Object.fromEntries(seen!.body)).toEqual({
      grant_type: "authorization_code",
      client_id: "cl_abc",
      client_secret: "shh",
      code: "CODE",
      code_verifier: "VERIFIER",
      redirect_uri: "https://example.com/api/auth/callback",
    });
  });

  it("throws on a non-2xx response without leaking the body", async () => {
    const fakeFetch = (async () => new Response("secret details", { status: 400 })) as unknown as typeof fetch;
    await expect(
      exchangeCode({ clientId: "a", clientSecret: "b", code: "c", verifier: "d", redirectUri: "e", fetchImpl: fakeFetch }),
    ).rejects.toThrow("Token endpoint responded 400");
  });
});

describe("ID token verification", async () => {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const other = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), alg: "RS256", use: "sig", kid: "k1" };
  const keys = createLocalJWKSet({ keys: [jwk] });

  const mint = (over: { aud?: string; iss?: string; nonce?: string; exp?: number | string; key?: CryptoKey; sub?: string } = {}) =>
    new SignJWT({ nonce: over.nonce ?? "NONCE", name: "Ada", preferred_username: "ada" })
      .setProtectedHeader({ alg: "RS256", kid: "k1" })
      .setSubject(over.sub ?? "user_123")
      .setIssuer(over.iss ?? "https://vercel.com")
      .setAudience(over.aud ?? "cl_abc")
      .setIssuedAt()
      .setExpirationTime(over.exp ?? "5m")
      .sign(over.key ?? privateKey);

  const verify = (token: string, nonce = "NONCE") => verifyIdToken(token, { clientId: "cl_abc", nonce, keys });

  it("accepts a valid token", async () => {
    expect(await verify(await mint())).toEqual({ sub: "user_123", name: "Ada", username: "ada" });
  });
  it("rejects wrong audience, issuer, nonce, expiry and a foreign signing key", async () => {
    await expect(verify(await mint({ aud: "someone-else" }))).rejects.toThrow();
    await expect(verify(await mint({ iss: "https://evil.example" }))).rejects.toThrow();
    await expect(verify(await mint({ nonce: "REPLAYED" }))).rejects.toThrow(/nonce/);
    await expect(verify(await mint({ exp: Math.floor(Date.now() / 1000) - 60 }))).rejects.toThrow();
    await expect(verify(await mint({ key: other.privateKey }))).rejects.toThrow();
  });
});
