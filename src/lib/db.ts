import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Thrown when the Supabase environment variables are missing. */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

let client: SupabaseClient | undefined;

/**
 * Server-only Supabase client using the service-role (secret) key.
 *
 * The tables have RLS enabled with no policies, so the public anon key cannot
 * touch them - everything goes through this client, and every write is gated by
 * `requireAdmin()` (see lib/data.ts). Never import this from a Client Component.
 */
export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new ConfigError(
      "Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY).",
    );
  }
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
