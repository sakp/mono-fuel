import { describe, expect, it } from "vitest";
import { columnPath, niceScale } from "./chart";

describe("niceScale", () => {
  it("rounds the axis up to clean ticks", () => {
    expect(niceScale(131)).toEqual({ max: 150, step: 50, ticks: [0, 50, 100, 150] });
    expect(niceScale(7)).toEqual({ max: 8, step: 2, ticks: [0, 2, 4, 6, 8] });
    expect(niceScale(120)).toEqual({ max: 150, step: 50, ticks: [0, 50, 100, 150] });
  });
  it("never cuts off the data", () => {
    for (const v of [0.3, 1, 9.99, 10, 99, 140, 1234.5, 98_765]) {
      expect(niceScale(v).max).toBeGreaterThanOrEqual(v);
    }
  });
  it("handles empty / zero / junk", () => {
    expect(niceScale(0).max).toBe(1);
    expect(niceScale(Number.NaN).max).toBe(1);
    expect(niceScale(-5).max).toBe(1);
  });
  it("has no floating point noise in ticks", () => {
    for (const t of niceScale(2.4, 5).ticks) expect(t).toBe(Number(t.toFixed(6)));
  });
});

describe("columnPath", () => {
  it("draws nothing for zero height", () => {
    expect(columnPath(0, 100, 20, 0)).toBe("");
  });
  it("rounds the top and squares the baseline", () => {
    expect(columnPath(10, 100, 20, 50)).toBe("M10 100 V54 Q10 50 14 50 H26 Q30 50 30 54 V100Z");
  });
  it("shrinks the radius for very short columns", () => {
    // radius clamps to the 2px height, so the curve spans the whole column
    expect(columnPath(10, 100, 20, 2)).toBe("M10 100 V100 Q10 98 12 98 H28 Q30 98 30 100 V100Z");
  });
});
