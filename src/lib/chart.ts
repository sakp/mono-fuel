// Small pure helpers for the hand-rolled SVG charts.

/** Rounds a rough step up to a "nice" number: 1, 2, 2.5, 5 or 10 times a power of ten. */
function niceStep(rough: number): number {
  const exp = Math.floor(Math.log10(rough));
  const base = 10 ** exp;
  const f = rough / base;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * base;
}

/** An axis from 0 to a clean maximum with about `count` evenly spaced ticks. */
export function niceScale(maxValue: number, count = 4): { max: number; ticks: number[]; step: number } {
  if (!Number.isFinite(maxValue) || maxValue <= 0) return { max: 1, ticks: [0, 1], step: 1 };
  const step = niceStep(maxValue / count);
  const max = Math.ceil(maxValue / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= max + step / 2; v += step) ticks.push(Math.round(v * 1e9) / 1e9);
  return { max, ticks, step };
}

/** A column with a rounded top (data end) and a square bottom (baseline). */
export function columnPath(x: number, baseline: number, width: number, height: number, radius = 4): string {
  const h = Math.max(0, height);
  const r = Math.min(radius, width / 2, h);
  const top = baseline - h;
  if (h === 0) return "";
  return `M${x} ${baseline} V${top + r} Q${x} ${top} ${x + r} ${top} H${x + width - r} Q${x + width} ${top} ${x + width} ${top + r} V${baseline}Z`;
}
