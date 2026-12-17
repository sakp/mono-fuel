import "server-only";
import { parseAllowlist } from "./tokens";

export type AuthEnv =
  | { ok: true; clientId: string; clientSecret: string; sessionSecret: string; adminIds: string[]; baseUrl?: string }
  | { ok: false; missing: string[] };

/** Reads and validates auth configuration, reporting (never throwing on) what is missing. */
export function authEnv(): AuthEnv {
  const clientId = process.env.AUTH_VERCEL_CLIENT_ID?.trim();
  const clientSecret = process.env.AUTH_VERCEL_CLIENT_SECRET?.trim();
  const sessionSecret = process.env.SESSION_SECRET?.trim();
  const adminIds = parseAllowlist(process.env.ADMIN_USER_IDS);

  const missing: string[] = [];
  if (!clientId) missing.push("AUTH_VERCEL_CLIENT_ID");
  if (!clientSecret) missing.push("AUTH_VERCEL_CLIENT_SECRET");
  if (!sessionSecret) missing.push("SESSION_SECRET");
  else if (sessionSecret.length < 32) missing.push("SESSION_SECRET (must be at least 32 characters)");
  if (adminIds.length === 0) missing.push("ADMIN_USER_IDS");
  if (missing.length || !clientId || !clientSecret || !sessionSecret) return { ok: false, missing };

  const baseUrl = process.env.AUTH_BASE_URL?.trim().replace(/\/+$/, "") || undefined;
  return { ok: true, clientId, clientSecret, sessionSecret, adminIds, baseUrl };
}
