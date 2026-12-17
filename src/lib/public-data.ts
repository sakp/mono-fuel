import { ConfigError } from "@/lib/db";
import { DataError, getFills, getSettings } from "@/lib/data";
import type { Settings } from "@/lib/settings";
import type { Fill } from "@/lib/stats";

export type PublicData =
  | { ok: true; settings: Settings; fills: Fill[] }
  | { ok: false; reason: "not-configured" | "missing-tables" | "error" };

/**
 * Everything the public dashboard needs, read from the database on every
 * request (the page streams it in behind <Suspense>, so the shell is still
 * instant). Deliberately NOT cached: this is a tiny personal log, and a cache
 * with tag invalidation can serve stale data when two admin writes land close
 * together (an in-flight regeneration re-stores the older snapshot after the
 * newer write has already expired it). Always-fresh beats a saved query here.
 *
 * Never throws: failures are classified so the page can say what to fix.
 */
export async function getPublicData(): Promise<PublicData> {
  try {
    const [settings, fills] = await Promise.all([getSettings(), getFills()]);
    return { ok: true, settings, fills };
  } catch (error) {
    if (error instanceof ConfigError) return { ok: false, reason: "not-configured" };
    if (error instanceof DataError && error.kind === "missing-tables") return { ok: false, reason: "missing-tables" };
    console.error("[data] Failed to load public data:", error instanceof Error ? error.message : error);
    return { ok: false, reason: "error" };
  }
}
