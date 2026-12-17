import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import type { AdminSession } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/settings";
import type { Fill } from "@/lib/stats";

/** A failed query, classified so the UI can say something useful. */
export class DataError extends Error {
  constructor(
    message: string,
    readonly kind: "missing-tables" | "failed",
  ) {
    super(message);
    this.name = "DataError";
  }
}

function fail(error: PostgrestError): never {
  // PGRST205: table not in schema cache; 42P01: undefined_table
  const missing = error.code === "PGRST205" || error.code === "42P01";
  throw new DataError(
    missing ? "Database tables are missing. Run `npm run db:migrate`." : error.message,
    missing ? "missing-tables" : "failed",
  );
}

type FillRow = { id: number; filled_on: string; cost: number | string; distance_km: number | string | null };

const toFill = (r: FillRow): Fill => ({
  id: r.id,
  filledOn: r.filled_on,
  cost: Number(r.cost),
  distanceKm: r.distance_km === null ? null : Number(r.distance_km),
});

// ---------------------------------------------------------------- reads (public)

export async function getSettings(): Promise<Settings> {
  const { data, error } = await db()
    .from("fuel_settings")
    .select("start_name,start_lat,start_lng,distance_unit,currency")
    .eq("id", 1)
    .maybeSingle();
  if (error) fail(error);
  if (!data) return DEFAULT_SETTINGS;
  return {
    start: { name: data.start_name, lat: Number(data.start_lat), lng: Number(data.start_lng) },
    distanceUnit: data.distance_unit === "mi" ? "mi" : "km",
    currency: data.currency,
  };
}

export async function getFills(): Promise<Fill[]> {
  const { data, error } = await db()
    .from("fuel_fills")
    .select("id,filled_on,cost,distance_km")
    .order("filled_on", { ascending: true })
    .order("id", { ascending: true });
  if (error) fail(error);
  return (data as FillRow[]).map(toFill);
}

// --------------------------------------------------------------- writes (admin only)
// Each takes an `AdminSession` first: you can only get one from `requireAdmin()`.

export type FillInput = { filledOn: string; cost: number; distanceKm: number | null };

export async function insertFill(_admin: AdminSession, input: FillInput): Promise<void> {
  const { error } = await db()
    .from("fuel_fills")
    .insert({ filled_on: input.filledOn, cost: input.cost, distance_km: input.distanceKm });
  if (error) fail(error);
}

export async function updateFill(
  _admin: AdminSession,
  id: number,
  patch: { filledOn: string; cost: number; distanceKm?: number | null },
): Promise<void> {
  const row: Record<string, unknown> = {
    filled_on: patch.filledOn,
    cost: patch.cost,
    updated_at: new Date().toISOString(),
  };
  if (patch.distanceKm !== undefined) row.distance_km = patch.distanceKm;
  const { data, error } = await db().from("fuel_fills").update(row).eq("id", id).select("id");
  if (error) fail(error);
  if (!data?.length) throw new DataError("That bill no longer exists.", "failed");
}

export async function deleteFill(_admin: AdminSession, id: number): Promise<void> {
  const { error } = await db().from("fuel_fills").delete().eq("id", id);
  if (error) fail(error);
}

export async function countFills(_admin: AdminSession): Promise<number> {
  const { count, error } = await db().from("fuel_fills").select("id", { count: "exact", head: true });
  if (error) fail(error);
  return count ?? 0;
}

export async function saveSettings(_admin: AdminSession, s: Settings): Promise<void> {
  const { error } = await db()
    .from("fuel_settings")
    .upsert({
      id: 1,
      start_name: s.start.name,
      start_lat: s.start.lat,
      start_lng: s.start.lng,
      distance_unit: s.distanceUnit,
      currency: s.currency,
      updated_at: new Date().toISOString(),
    });
  if (error) fail(error);
}
