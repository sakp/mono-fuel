import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authEnv } from "./env";
import { SESSION_COOKIE, isAllowedAdmin, verifySession } from "./tokens";

/**
 * Proof that the caller is a signed-in, allow-listed admin. Every data mutation
 * takes one as its first argument, so a write cannot be written without first
 * going through `requireAdmin()`.
 */
export type AdminSession = { sub: string; name: string | null; username: string | null };

/** The signed-in admin, or null. Re-checks the allowlist on every call, so removing an ID revokes access at once. */
export async function getAdmin(): Promise<AdminSession | null> {
  // Read the cookie jar FIRST, before any early return. This is what makes the
  // calling route request-time. If we returned early when auth is unconfigured
  // (e.g. during `next build`, which has no session), Next would see no
  // request-time access and prerender the page - baking the "not signed in"
  // redirect into the static output for every visitor, admins included.
  const cookieStore = await cookies();
  const env = authEnv();
  if (!env.ok) return null;
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const claims = await verifySession(env.sessionSecret, token);
  if (!claims || !isAllowedAdmin(claims.sub, env.adminIds)) return null;
  return { sub: claims.sub, name: claims.name, username: claims.username };
}

/** Use at the top of every admin page AND every server action - never rely on the layout or proxy alone. */
export async function requireAdmin(): Promise<AdminSession> {
  const admin = await getAdmin();
  if (!admin) redirect("/login");
  return admin;
}

export function cookieOptions(maxAgeSeconds: number, path = "/") {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path,
    maxAge: maxAgeSeconds,
  };
}
