import { describe, expect, it } from "vitest";
import { buildJourney, haversineKm, locate, EARTH_CIRCUMFERENCE_KM, START_PRESETS } from "./journey";
import { formatDistance, formatMoney, kmToUnit, unitToKm } from "./units";

const lopburi = START_PRESETS.find((p) => p.id === "lopburi")!;

describe("haversine", () => {
  it("Lopburi -> Bangkok is roughly 120-130 km as the crow flies", () => {
    const d = haversineKm(lopburi, { lat: 13.7563, lng: 100.5018 });
    expect(d).toBeGreaterThan(110);
    expect(d).toBeLessThan(135);
  });
  it("is symmetric and zero for the same point", () => {
    const a = { lat: 10, lng: 20 };
    const b = { lat: -33, lng: 151 };
    expect(haversineKm(a, a)).toBeCloseTo(0);
    expect(haversineKm(a, b)).toBeCloseTo(haversineKm(b, a));
  });
});

describe("journey from Lopburi", () => {
  const stages = buildJourney(lopburi);

  it("starts at home, ends with a full lap, and is strictly ordered", () => {
    expect(stages[0]).toMatchObject({ role: "start", atKm: 0, name: "Lopburi, Thailand" });
    expect(stages.at(-1)).toMatchObject({ role: "finish", atKm: EARTH_CIRCUMFERENCE_KM });
    for (let i = 1; i < stages.length; i++) expect(stages[i].atKm).toBeGreaterThanOrEqual(stages[i - 1].atKm);
  });

  it("the spec example: at 200 km the background is Bangkok", () => {
    const pos = locate(stages, 200);
    expect(pos.current.id).toBe("bangkok");
    expect(pos.next?.id).toBe("angkor");
    expect(pos.remainingKm).toBeGreaterThan(0);
  });

  it("before the first landmark you are still at the start", () => {
    expect(locate(stages, 0).current.role).toBe("start");
    expect(locate(stages, 10).current.role).toBe("start");
    expect(locate(stages, 10).legProgress).toBeGreaterThan(0);
  });

  it("past a full lap the journey is finished", () => {
    const pos = locate(stages, 50_000);
    expect(pos.finished).toBe(true);
    expect(pos.current.role).toBe("finish");
    expect(pos.next).toBeNull();
  });

  it("garbage input is treated as 0 km", () => {
    expect(locate(stages, Number.NaN).currentIndex).toBe(0);
    expect(locate(stages, -5).currentIndex).toBe(0);
  });
});

describe("changing the start location re-orders the tour", () => {
  it("skips a landmark you start next to", () => {
    const bangkok = START_PRESETS.find((p) => p.id === "bangkok")!;
    const ids = buildJourney(bangkok).map((s) => s.id);
    expect(ids).not.toContain("bangkok"); // Wat Arun is < 25 km away
    const paris = buildJourney({ name: "Paris", lat: 48.8566, lng: 2.3522 }).map((s) => s.id);
    expect(paris).not.toContain("paris");
    expect(paris[1]).toBe("london"); // nearest landmark from Paris
  });
});

describe("units", () => {
  it("round-trips miles <-> km", () => {
    expect(kmToUnit(160.9344, "mi")).toBeCloseTo(100);
    expect(unitToKm(100, "mi")).toBeCloseTo(160.934, 3);
    expect(unitToKm(120, "km")).toBe(120);
  });
  it("formats", () => {
    expect(formatDistance(1234.56, "km")).toBe("1,234.6 km");
    expect(formatDistance(160.9344, "mi")).toBe("100 mi");
    expect(formatMoney(140, "THB")).toBe("฿140");
    expect(formatMoney(1.1667, "THB", 2)).toBe("฿1.17");
  });
});
