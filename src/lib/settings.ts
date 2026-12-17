import type { StartLocation } from "@/lib/journey";
import type { DistanceUnit } from "@/lib/units";

export type Settings = {
  start: StartLocation;
  distanceUnit: DistanceUnit;
  currency: string;
};

export const DEFAULT_SETTINGS: Settings = {
  start: { name: "Lopburi, Thailand", lat: 14.7995, lng: 100.6534 },
  distanceUnit: "km",
  currency: "THB",
};
