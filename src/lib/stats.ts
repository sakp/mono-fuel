// Pure fuel maths. No I/O, no framework imports - easy to test.
//
// DATA MODEL (important):
//   bill 0   : cost only.
//   bill x   : its own cost + the distance driven on bill (x-1)'s fuel.
// So the distance stored on row x belongs to the *tank bought at row x-1*.
// A "tank" pairs bill k's cost with the distance entered on bill k+1. The newest
// bill has no distance yet: its fuel is still in the bike.

export type Fill = {
  id: number;
  /** Calendar date, YYYY-MM-DD */
  filledOn: string;
  cost: number;
  /** Distance driven on the PREVIOUS bill's fuel, in km. Ignored on bill 0. */
  distanceKm: number | null;
};

/** One bill together with the distance its fuel earned. */
export type Tank = {
  /** Bill number, starting at 0 */
  no: number;
  id: number;
  filledOn: string;
  cost: number;
  /** Distance earned by this bill's fuel (km); null while still in the tank. */
  distanceKm: number | null;
  /** cost / distance, in currency per km; null while still in the tank. */
  costPerKm: number | null;
};

export type Summary = {
  billCount: number;
  /** Everything ever paid, including the newest bill. */
  totalCost: number;
  /** Sum of all distances entered (bill 1 onwards), km. */
  totalDistanceKm: number;
  /** Bills whose fuel has been fully measured. */
  measuredTanks: number;
  /** Cost of only the measured bills - the fair numerator for cost/km. */
  measuredCost: number;
  /** measuredCost / totalDistanceKm; null until one tank is measured. */
  costPerKm: number | null;
  avgDistancePerTankKm: number | null;
  avgCostPerBill: number | null;
  latest: { no: number; cost: number; filledOn: string } | null;
};

/** Stable chronological order: by date, then by creation order. */
export function sortFills(fills: readonly Fill[]): Fill[] {
  return [...fills].sort((a, b) =>
    a.filledOn === b.filledOn ? a.id - b.id : a.filledOn < b.filledOn ? -1 : 1,
  );
}

/** distance entered on a row, ignoring bill 0 and invalid values. */
function enteredDistance(sorted: readonly Fill[], index: number): number | null {
  if (index === 0) return null;
  const d = sorted[index].distanceKm;
  return d !== null && Number.isFinite(d) && d >= 0 ? d : null;
}

export function toTanks(fills: readonly Fill[]): Tank[] {
  const sorted = sortFills(fills);
  return sorted.map((fill, i) => {
    const distanceKm = i + 1 < sorted.length ? enteredDistance(sorted, i + 1) : null;
    const costPerKm = distanceKm !== null && distanceKm > 0 ? fill.cost / distanceKm : null;
    return { no: i, id: fill.id, filledOn: fill.filledOn, cost: fill.cost, distanceKm, costPerKm };
  });
}

/**
 * One bill as the chart and table show it: the bill's own cost, and the
 * distance that was LOGGED ON this bill.
 */
export type BillRow = {
  /** Bill number, starting at 0 */
  no: number;
  id: number;
  filledOn: string;
  cost: number;
  /**
   * Distance ridden since the previous bill (km), exactly as entered on this
   * bill. null on bill 0 (there is no earlier bill) or when it was left blank,
   * so the distance series starts at bill 1.
   */
  distanceKm: number | null;
  /** The PREVIOUS bill's cost / this distance: what that bill's fuel cost per km. */
  costPerKm: number | null;
};

export function toBillRows(fills: readonly Fill[]): BillRow[] {
  const sorted = sortFills(fills);
  return sorted.map((fill, i) => {
    const distanceKm = enteredDistance(sorted, i);
    const previous = i > 0 ? sorted[i - 1] : null;
    const costPerKm = previous && distanceKm !== null && distanceKm > 0 ? previous.cost / distanceKm : null;
    return { no: i, id: fill.id, filledOn: fill.filledOn, cost: fill.cost, distanceKm, costPerKm };
  });
}

export function summarize(fills: readonly Fill[]): Summary {
  const sorted = sortFills(fills);
  const tanks = toTanks(sorted);

  const totalCost = sorted.reduce((sum, f) => sum + f.cost, 0);
  const totalDistanceKm = sorted.reduce((sum, _f, i) => sum + (enteredDistance(sorted, i) ?? 0), 0);

  const measured = tanks.filter((t) => t.distanceKm !== null);
  const measuredCost = measured.reduce((sum, t) => sum + t.cost, 0);
  const measuredDistance = measured.reduce((sum, t) => sum + (t.distanceKm ?? 0), 0);

  const last = sorted.at(-1);
  return {
    billCount: sorted.length,
    totalCost,
    totalDistanceKm,
    measuredTanks: measured.length,
    measuredCost,
    costPerKm: measuredDistance > 0 ? measuredCost / measuredDistance : null,
    avgDistancePerTankKm: measured.length ? measuredDistance / measured.length : null,
    avgCostPerBill: sorted.length ? totalCost / sorted.length : null,
    latest: last ? { no: sorted.length - 1, cost: last.cost, filledOn: last.filledOn } : null,
  };
}
