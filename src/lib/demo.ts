import type { Settings } from "@/lib/settings";
import type { Fill } from "@/lib/stats";

// Deterministic sample data for /demo, so the page can be previewed (and
// screenshotted) before any real bill exists. Nothing here touches the database.

export const DEMO_SETTINGS: Settings = {
  start: { name: "Lopburi, Thailand", lat: 14.7995, lng: 100.6534 },
  distanceUnit: "km",
  currency: "THB",
};

const COSTS = [140, 130, 145, 140, 135, 150, 140, 130, 145, 140, 135, 140, 150, 145, 130, 140, 145, 135];
const DISTANCES = [null, 121, 118, 127, 124, 117, 131, 120, 116, 128, 122, 119, 133, 125, 118, 126, 121, 124];

export const DEMO_FILLS: Fill[] = COSTS.map((cost, i) => {
  const date = new Date(Date.UTC(2026, 4, 28 + i * 7 + (i % 3)));
  return {
    id: i + 1,
    filledOn: date.toISOString().slice(0, 10),
    cost,
    distanceKm: DISTANCES[i],
  };
});
