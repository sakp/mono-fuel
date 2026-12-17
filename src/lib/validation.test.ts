import { describe, expect, it } from "vitest";
import { parseCost, parseDate, parseDistance, parseSettings } from "./validation";

const NOW = Date.UTC(2026, 11, 17, 12); // 2026-12-17

describe("parseCost", () => {
  it("accepts normal values and rounds to satang/cents", () => {
    expect(parseCost("140")).toEqual({ ok: true, value: 140 });
    expect(parseCost(" 140.456 ")).toEqual({ ok: true, value: 140.46 });
  });
  it.each(["", "abc", "0", "-5", "1e9", "Infinity", "NaN"])("rejects %j", (raw) => {
    expect(parseCost(raw).ok).toBe(false);
  });
  it("rejects missing / non-string values", () => {
    expect(parseCost(null).ok).toBe(false);
    expect(parseCost(new File([], "x")).ok).toBe(false);
  });
});

describe("parseDistance", () => {
  it("converts miles to km", () => {
    const r = parseDistance("100", "mi");
    expect(r.ok && r.value).toBeCloseTo(160.934, 3);
  });
  it("keeps km as-is and allows 0", () => {
    expect(parseDistance("120.5", "km")).toEqual({ ok: true, value: 120.5 });
    expect(parseDistance("0", "km")).toEqual({ ok: true, value: 0 });
  });
  it.each(["", "x", "-1", "99999999"])("rejects %j", (raw) => {
    expect(parseDistance(raw, "km").ok).toBe(false);
  });
});

describe("parseDate", () => {
  it("accepts a real date", () => expect(parseDate("2026-06-24", NOW)).toEqual({ ok: true, value: "2026-06-24" }));
  it("accepts today and tomorrow-in-another-timezone", () => {
    expect(parseDate("2026-12-17", NOW).ok).toBe(true);
    expect(parseDate("2026-12-18", NOW).ok).toBe(true);
  });
  it.each(["", "24/06/2026", "2026-02-30", "2026-13-01", "1999-12-31", "2027-01-10"])("rejects %j", (raw) => {
    expect(parseDate(raw, NOW).ok).toBe(false);
  });
});

describe("parseSettings", () => {
  const form = (o: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(o)) f.set(k, v);
    return f;
  };
  const good = { startName: "Lopburi, Thailand", startLat: "14.7995", startLng: "100.6534", distanceUnit: "km", currency: "THB" };

  it("accepts valid settings", () => {
    expect(parseSettings(form(good))).toEqual({
      ok: true,
      value: { start: { name: "Lopburi, Thailand", lat: 14.7995, lng: 100.6534 }, distanceUnit: "km", currency: "THB" },
    });
  });
  it("normalises currency case", () => {
    const r = parseSettings(form({ ...good, currency: "usd" }));
    expect(r.ok && r.value.currency).toBe("USD");
  });
  it.each([
    { startName: "" },
    { startName: "x".repeat(81) },
    { startLat: "91" },
    { startLat: "" },
    { startLng: "-181" },
    { distanceUnit: "furlongs" },
    { currency: "ZZZ" },
  ])("rejects %j", (bad) => {
    expect(parseSettings(form({ ...good, ...bad })).ok).toBe(false);
  });
});
