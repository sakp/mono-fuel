// Server-side validation of admin form input. Pure functions; never trust the browser.

import { isCurrency, isDistanceUnit, unitToKm, type DistanceUnit } from "./units";

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const ok = <T>(value: T): Parsed<T> => ({ ok: true, value });
const err = (error: string): Parsed<never> => ({ ok: false, error });

function str(raw: FormDataEntryValue | null | undefined): string {
  return typeof raw === "string" ? raw.trim() : "";
}

function num(raw: FormDataEntryValue | null | undefined): number | null {
  const s = str(raw);
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function parseCost(raw: FormDataEntryValue | null | undefined): Parsed<number> {
  const n = num(raw);
  if (n === null) return err("Enter the cost of the bill as a number.");
  if (n <= 0) return err("The cost must be greater than 0.");
  if (n >= 10_000_000) return err("That cost looks too large.");
  return ok(Math.round(n * 100) / 100);
}

/** `raw` is typed in the display unit; the result is kilometres. */
export function parseDistance(raw: FormDataEntryValue | null | undefined, unit: DistanceUnit): Parsed<number> {
  const n = num(raw);
  if (n === null) return err("Enter the distance as a number.");
  if (n < 0) return err("The distance cannot be negative.");
  const km = unitToKm(n, unit);
  if (km >= 1_000_000) return err("That distance looks too large.");
  return ok(km);
}

/** A real calendar date (YYYY-MM-DD), not absurdly old or in the future. */
export function parseDate(raw: FormDataEntryValue | null | undefined, now = Date.now()): Parsed<string> {
  const s = str(raw);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return err("Pick a valid date.");
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) {
    return err("That date does not exist.");
  }
  if (y < 2000) return err("That date is too far in the past.");
  if (date.getTime() > now + 36 * 3600 * 1000) return err("The date cannot be in the future.");
  return ok(s);
}

export type SettingsInput = {
  start: { name: string; lat: number; lng: number };
  distanceUnit: DistanceUnit;
  currency: string;
};

export function parseSettings(form: FormData): Parsed<SettingsInput> {
  const name = str(form.get("startName"));
  if (name.length < 1 || name.length > 80) return err("Give the start location a name (1-80 characters).");

  const lat = num(form.get("startLat"));
  const lng = num(form.get("startLng"));
  if (lat === null || lat < -90 || lat > 90) return err("Latitude must be a number between -90 and 90.");
  if (lng === null || lng < -180 || lng > 180) return err("Longitude must be a number between -180 and 180.");

  const unit = str(form.get("distanceUnit"));
  if (!isDistanceUnit(unit)) return err("Choose kilometres or miles.");

  const currency = str(form.get("currency")).toUpperCase();
  if (!isCurrency(currency)) return err("Choose a currency from the list.");

  return ok({ start: { name, lat, lng }, distanceUnit: unit, currency });
}
