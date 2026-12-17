// Units & formatting. Distances are stored in kilometres; the display unit is a
// setting. Currency is a display label only (no conversion).

export type DistanceUnit = "km" | "mi";

export const DISTANCE_UNITS: { value: DistanceUnit; label: string }[] = [
  { value: "km", label: "Kilometres (km)" },
  { value: "mi", label: "Miles (mi)" },
];

export const KM_PER_MILE = 1.609344;

export const CURRENCIES: { code: string; name: string }[] = [
  { code: "THB", name: "Thai baht" },
  { code: "USD", name: "US dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "Pound sterling" },
  { code: "JPY", name: "Japanese yen" },
  { code: "CNY", name: "Chinese yuan" },
  { code: "KRW", name: "South Korean won" },
  { code: "SGD", name: "Singapore dollar" },
  { code: "MYR", name: "Malaysian ringgit" },
  { code: "IDR", name: "Indonesian rupiah" },
  { code: "VND", name: "Vietnamese dong" },
  { code: "PHP", name: "Philippine peso" },
  { code: "INR", name: "Indian rupee" },
  { code: "AUD", name: "Australian dollar" },
  { code: "NZD", name: "New Zealand dollar" },
  { code: "CAD", name: "Canadian dollar" },
  { code: "CHF", name: "Swiss franc" },
  { code: "HKD", name: "Hong Kong dollar" },
  { code: "TWD", name: "New Taiwan dollar" },
  { code: "AED", name: "UAE dirham" },
  { code: "BRL", name: "Brazilian real" },
  { code: "MXN", name: "Mexican peso" },
  { code: "ZAR", name: "South African rand" },
];

export function isDistanceUnit(value: unknown): value is DistanceUnit {
  return value === "km" || value === "mi";
}

export function isCurrency(value: unknown): value is string {
  return typeof value === "string" && CURRENCIES.some((c) => c.code === value);
}

/** km (stored) -> the display unit. */
export function kmToUnit(km: number, unit: DistanceUnit): number {
  return unit === "mi" ? km / KM_PER_MILE : km;
}

/** A value typed in the display unit -> km (stored), rounded to metres. */
export function unitToKm(value: number, unit: DistanceUnit): number {
  const km = unit === "mi" ? value * KM_PER_MILE : value;
  return Math.round(km * 1000) / 1000;
}

const LOCALE = "en-US";

export function formatNumber(value: number, maxFractionDigits = 1): string {
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFractionDigits,
  }).format(value);
}

/** "1,234.5 km" - converts from stored km. */
export function formatDistance(km: number, unit: DistanceUnit, maxFractionDigits = 1): string {
  return `${formatNumber(kmToUnit(km, unit), maxFractionDigits)} ${unit}`;
}

export function formatMoney(amount: number, currency: string, fractionDigits?: number): string {
  const fixed = fractionDigits !== undefined;
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: fixed ? fractionDigits : 0,
    maximumFractionDigits: fixed ? fractionDigits : 2,
  }).format(amount);
}

/** Currency-per-km -> currency per one display unit (per mile when the unit is miles). */
export function costPerUnit(costPerKm: number, unit: DistanceUnit): number {
  return unit === "mi" ? costPerKm * KM_PER_MILE : costPerKm;
}

/** Cost per one display unit of distance: "฿1.18 / km". `costPerKm` is currency per km. */
export function formatCostPerDistance(costPerKm: number, currency: string, unit: DistanceUnit): string {
  return `${formatMoney(costPerUnit(costPerKm, unit), currency, 2)} / ${unit}`;
}

/** "2026-06-24" -> "Jun 24, 2026" (no timezone shifting: the value is a calendar date). */
export function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return new Intl.DateTimeFormat(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}
