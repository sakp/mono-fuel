import { describe, expect, it } from "vitest";
import { summarize, toBillRows, toTanks, sortFills, type Fill } from "./stats";

const fill = (id: number, filledOn: string, cost: number, distanceKm: number | null): Fill => ({
  id,
  filledOn,
  cost,
  distanceKm,
});

describe("bill semantics: distance on bill x belongs to bill x-1's fuel", () => {
  // bill0 140 THB; bill1 140 THB + 120 km (earned by bill0); bill2 150 THB + 130 km (earned by bill1)
  const fills = [
    fill(1, "2026-06-01", 140, null),
    fill(2, "2026-06-10", 140, 120),
    fill(3, "2026-06-20", 150, 130),
  ];

  it("pairs each bill's cost with the NEXT bill's distance", () => {
    const tanks = toTanks(fills);
    expect(tanks.map((t) => [t.no, t.cost, t.distanceKm])).toEqual([
      [0, 140, 120],
      [1, 140, 130],
      [2, 150, null], // newest bill: fuel still in the tank
    ]);
    expect(tanks[0].costPerKm).toBeCloseTo(140 / 120);
    expect(tanks[2].costPerKm).toBeNull();
  });

  it("chart rows: distance sits on the bill it was entered on, so the distance series starts at bill 1", () => {
    const rows = toBillRows(fills);
    expect(rows.map((r) => [r.no, r.cost, r.distanceKm])).toEqual([
      [0, 140, null], // bill 0 has no distance
      [1, 140, 120],
      [2, 150, 130], // the newest bill shows the distance just logged
    ]);
    expect(rows[0].costPerKm).toBeNull();
    expect(rows[1].costPerKm).toBeCloseTo(140 / 120); // bill 0's fuel, ridden 120 km
    expect(rows[2].costPerKm).toBeCloseTo(140 / 130); // bill 1's fuel, ridden 130 km
  });

  it("chart rows agree with the tanks: row x cost/km == tank x-1 cost/km", () => {
    const tanks = toTanks(fills);
    const rows = toBillRows(fills);
    for (let x = 1; x < rows.length; x++) expect(rows[x].costPerKm).toBeCloseTo(tanks[x - 1].costPerKm!);
  });

  it("totals: spent counts every bill, cost/km only counts measured bills", () => {
    const s = summarize(fills);
    expect(s.billCount).toBe(3);
    expect(s.totalCost).toBe(430);
    expect(s.totalDistanceKm).toBe(250);
    expect(s.measuredTanks).toBe(2);
    expect(s.measuredCost).toBe(280); // NOT 430: the 150 THB bill hasn't earned distance yet
    expect(s.costPerKm).toBeCloseTo(280 / 250);
    expect(s.avgDistancePerTankKm).toBe(125);
    expect(s.latest).toEqual({ no: 2, cost: 150, filledOn: "2026-06-20" });
  });
});

describe("edge cases", () => {
  it("empty log", () => {
    const s = summarize([]);
    expect(s).toMatchObject({ billCount: 0, totalCost: 0, totalDistanceKm: 0, costPerKm: null, latest: null });
    expect(toTanks([])).toEqual([]);
  });

  it("bill 0 only: nothing is measured yet", () => {
    const s = summarize([fill(1, "2026-06-01", 140, null)]);
    expect(s.totalCost).toBe(140);
    expect(s.totalDistanceKm).toBe(0);
    expect(s.costPerKm).toBeNull();
  });

  it("ignores a distance stored on bill 0", () => {
    const s = summarize([fill(1, "2026-06-01", 140, 999), fill(2, "2026-06-10", 140, 120)]);
    expect(s.totalDistanceKm).toBe(120);
    expect(toBillRows([fill(1, "2026-06-01", 140, 999), fill(2, "2026-06-10", 140, 120)])[0].distanceKm).toBeNull();
  });

  it("chart rows: empty log, and a blank or zero distance gives no cost/km", () => {
    expect(toBillRows([])).toEqual([]);
    const rows = toBillRows([
      fill(1, "2026-06-01", 100, null),
      fill(2, "2026-06-10", 100, null), // distance forgotten
      fill(3, "2026-06-20", 100, 0), // zero distance: no division by zero
    ]);
    expect(rows.map((r) => r.distanceKm)).toEqual([null, null, 0]);
    expect(rows.map((r) => r.costPerKm)).toEqual([null, null, null]);
  });

  it("orders by date then id, regardless of input order", () => {
    const sorted = sortFills([
      fill(3, "2026-06-20", 3, 1),
      fill(2, "2026-06-10", 2, 1),
      fill(5, "2026-06-10", 5, 1),
      fill(1, "2026-06-01", 1, null),
    ]);
    expect(sorted.map((f) => f.id)).toEqual([1, 2, 5, 3]);
  });

  it("a missing distance on a later bill leaves that tank unmeasured instead of skewing cost/km", () => {
    const s = summarize([
      fill(1, "2026-06-01", 100, null),
      fill(2, "2026-06-10", 100, null), // distance forgotten
      fill(3, "2026-06-20", 100, 100),
    ]);
    expect(s.measuredTanks).toBe(1); // only bill 1 (100 THB) earned the 100 km
    expect(s.costPerKm).toBeCloseTo(1);
  });
});
