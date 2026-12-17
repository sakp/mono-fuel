// The imaginary world tour. Landmarks are fixed; the ORDER is derived from the
// start location (editable in the admin), by straight-line (great-circle)
// distance from it. As total distance grows the rider "reaches" each landmark in
// turn, and the scene background switches to the latest one reached.

export type LatLng = { lat: number; lng: number };

export type LandmarkKind =
  | "home"
  | "ayutthaya"
  | "wat-arun"
  | "angkor"
  | "beach"
  | "singapore"
  | "taj"
  | "greatwall"
  | "fuji"
  | "dubai"
  | "sydney"
  | "giza"
  | "moscow"
  | "colosseum"
  | "eiffel"
  | "bigben"
  | "goldengate"
  | "liberty"
  | "christ"
  | "machu";

export type Landmark = LatLng & {
  id: string;
  name: string;
  country: string;
  kind: LandmarkKind;
  blurb: string;
  /** Sky gradient, top -> horizon. */
  sky: [string, string];
  /** Silhouette / far hills colour. */
  far: string;
  /** Road-side ground colour. */
  ground: string;
  /** What hangs in the sky. */
  sun: "sun" | "moon" | "none";
};

export const EARTH_CIRCUMFERENCE_KM = 40075;
/** Landmarks closer than this to the start are skipped (you are basically there). */
const MIN_STOP_KM = 25;

const EARTH_RADIUS_KM = 6371.0088;

export function haversineKm(a: LatLng, b: LatLng): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const LANDMARKS: Landmark[] = [
  {
    id: "ayutthaya", name: "Ayutthaya Historical Park", country: "Thailand", kind: "ayutthaya",
    lat: 14.3569, lng: 100.5676, blurb: "Temple ruins of the old Siamese capital.",
    sky: ["#5b86c9", "#f6c28b"], far: "#7a4a3a", ground: "#6b7a4a", sun: "sun",
  },
  {
    id: "bangkok", name: "Wat Arun, Bangkok", country: "Thailand", kind: "wat-arun",
    lat: 13.7437, lng: 100.4889, blurb: "The Temple of Dawn on the Chao Phraya river.",
    sky: ["#7a6bb8", "#ffb38a"], far: "#4a3a63", ground: "#5d6b52", sun: "sun",
  },
  {
    id: "angkor", name: "Angkor Wat", country: "Cambodia", kind: "angkor",
    lat: 13.4125, lng: 103.867, blurb: "The largest religious monument in the world.",
    sky: ["#3e5c9a", "#f7a96b"], far: "#3d3340", ground: "#56693f", sun: "sun",
  },
  {
    id: "phuket", name: "Andaman Sea, Phuket", country: "Thailand", kind: "beach",
    lat: 7.8804, lng: 98.3923, blurb: "Palm-fringed beaches on the Andaman coast.",
    sky: ["#3aa0e0", "#bfe8f5"], far: "#2f7d6b", ground: "#d9c58f", sun: "sun",
  },
  {
    id: "singapore", name: "Marina Bay Sands", country: "Singapore", kind: "singapore",
    lat: 1.2834, lng: 103.8607, blurb: "A ship-topped skyline over the bay.",
    sky: ["#0b1030", "#37508f"], far: "#0a0d24", ground: "#2a3350", sun: "moon",
  },
  {
    id: "taj", name: "Taj Mahal", country: "India", kind: "taj",
    lat: 27.1751, lng: 78.0421, blurb: "White marble mausoleum in Agra.",
    sky: ["#7fb4e8", "#fbe3c8"], far: "#b58a66", ground: "#a79a6b", sun: "sun",
  },
  {
    id: "greatwall", name: "Great Wall, Badaling", country: "China", kind: "greatwall",
    lat: 40.3599, lng: 116.0204, blurb: "Watchtowers along the ridgeline.",
    sky: ["#6fa8dc", "#dfeaf2"], far: "#5a6b55", ground: "#7a8450", sun: "sun",
  },
  {
    id: "fuji", name: "Mount Fuji", country: "Japan", kind: "fuji",
    lat: 35.3606, lng: 138.7274, blurb: "Japan's sacred, snow-capped volcano.",
    sky: ["#6d87c9", "#f4b9b5"], far: "#3c4a78", ground: "#5a7a55", sun: "sun",
  },
  {
    id: "dubai", name: "Burj Khalifa", country: "United Arab Emirates", kind: "dubai",
    lat: 25.1972, lng: 55.2744, blurb: "The tallest tower on Earth.",
    sky: ["#16275b", "#e98a5d"], far: "#1c1f3f", ground: "#b99a6a", sun: "sun",
  },
  {
    id: "sydney", name: "Sydney Opera House", country: "Australia", kind: "sydney",
    lat: -33.8568, lng: 151.2153, blurb: "White sails on Sydney Harbour.",
    sky: ["#4aa3e0", "#cfe9f7"], far: "#3a6f9a", ground: "#7d9a5c", sun: "sun",
  },
  {
    id: "giza", name: "Pyramids of Giza", country: "Egypt", kind: "giza",
    lat: 29.9792, lng: 31.1342, blurb: "Ancient tombs on the desert plateau.",
    sky: ["#78b6e8", "#f9dfae"], far: "#b98a52", ground: "#d8b878", sun: "sun",
  },
  {
    id: "moscow", name: "St Basil's Cathedral", country: "Russia", kind: "moscow",
    lat: 55.7525, lng: 37.6231, blurb: "Candy-coloured domes on Red Square.",
    sky: ["#3b3f7a", "#d9a0a8"], far: "#4b2f3f", ground: "#3a3f55", sun: "moon",
  },
  {
    id: "rome", name: "Colosseum, Rome", country: "Italy", kind: "colosseum",
    lat: 41.8902, lng: 12.4922, blurb: "The great amphitheatre of ancient Rome.",
    sky: ["#6aa0d8", "#f5d19b"], far: "#8a5b3d", ground: "#7a8a55", sun: "sun",
  },
  {
    id: "paris", name: "Eiffel Tower, Paris", country: "France", kind: "eiffel",
    lat: 48.8584, lng: 2.2945, blurb: "Iron lattice lit up against the night.",
    sky: ["#14183f", "#4c3f7d"], far: "#0e1030", ground: "#2e3050", sun: "moon",
  },
  {
    id: "london", name: "Big Ben, London", country: "United Kingdom", kind: "bigben",
    lat: 51.5007, lng: -0.1246, blurb: "The clock tower beside the Thames.",
    sky: ["#8c9aa8", "#cfd6dc"], far: "#5b6672", ground: "#6e7a68", sun: "none",
  },
  {
    id: "goldengate", name: "Golden Gate Bridge", country: "United States", kind: "goldengate",
    lat: 37.8199, lng: -122.4783, blurb: "International-orange spans in the fog.",
    sky: ["#8fb4cf", "#f2d8c4"], far: "#4a6a85", ground: "#6f7f62", sun: "sun",
  },
  {
    id: "liberty", name: "Statue of Liberty", country: "United States", kind: "liberty",
    lat: 40.6892, lng: -74.0445, blurb: "Lady Liberty in New York Harbor.",
    sky: ["#2a2f6b", "#f08a6e"], far: "#2a2a4d", ground: "#4e6a6a", sun: "sun",
  },
  {
    id: "rio", name: "Christ the Redeemer", country: "Brazil", kind: "christ",
    lat: -22.9519, lng: -43.2105, blurb: "Arms wide over Rio from Corcovado.",
    sky: ["#46a8ea", "#d0f0f8"], far: "#2f6b57", ground: "#5f9a5c", sun: "sun",
  },
  {
    id: "machu", name: "Machu Picchu", country: "Peru", kind: "machu",
    lat: -13.1631, lng: -72.545, blurb: "The lost Inca city above the clouds.",
    sky: ["#7aa6b8", "#d9e6df"], far: "#3f6a55", ground: "#6f8f5a", sun: "sun",
  },
];

export type Stage = Landmark & {
  /** Position on the route: cumulative km from the start. */
  atKm: number;
  role: "start" | "stop" | "finish";
};

export type StartLocation = LatLng & { name: string };

/** The full tour for a given start: start -> landmarks by distance -> back home. */
export function buildJourney(start: StartLocation): Stage[] {
  const home = {
    kind: "home" as const,
    sky: ["#6fb1e8", "#d8efff"] as [string, string],
    far: "#3f6b8c",
    ground: "#6f8f5a",
    sun: "sun" as const,
    lat: start.lat,
    lng: start.lng,
    country: "",
  };

  const first: Stage = {
    ...home,
    id: "start",
    name: start.name,
    blurb: "Where every journey begins.",
    atKm: 0,
    role: "start",
  };

  const stops: Stage[] = LANDMARKS.map((l) => ({
    ...l,
    atKm: haversineKm(start, l),
    role: "stop" as const,
  }))
    .filter((s) => s.atKm >= MIN_STOP_KM)
    .sort((a, b) => a.atKm - b.atKm);

  const last: Stage = {
    ...home,
    id: "finish",
    name: `Back home in ${start.name}`,
    blurb: "A full lap around the planet.",
    sky: ["#d78a3c", "#ffe7a8"],
    atKm: EARTH_CIRCUMFERENCE_KM,
    role: "finish",
  };

  return [first, ...stops, last];
}

export type Position = {
  /** Index into `stages` of the most recent stage reached. */
  currentIndex: number;
  current: Stage;
  next: Stage | null;
  /** 0..1 progress between `current` and `next`. */
  legProgress: number;
  remainingKm: number;
  finished: boolean;
};

export function locate(stages: readonly Stage[], totalKm: number): Position {
  const km = Number.isFinite(totalKm) && totalKm > 0 ? totalKm : 0;
  let currentIndex = 0;
  for (let i = 0; i < stages.length; i++) {
    if (stages[i].atKm <= km) currentIndex = i;
    else break;
  }
  const current = stages[currentIndex];
  const next = stages[currentIndex + 1] ?? null;
  if (!next) {
    return { currentIndex, current, next: null, legProgress: 1, remainingKm: 0, finished: true };
  }
  const span = next.atKm - current.atKm;
  return {
    currentIndex,
    current,
    next,
    legProgress: span > 0 ? Math.min(1, Math.max(0, (km - current.atKm) / span)) : 0,
    remainingKm: Math.max(0, next.atKm - km),
    finished: false,
  };
}

/** Handy starting points for the admin; any lat/lng can still be typed in. */
export const START_PRESETS: (StartLocation & { id: string })[] = [
  { id: "lopburi", name: "Lopburi, Thailand", lat: 14.7995, lng: 100.6534 },
  { id: "bangkok", name: "Bangkok, Thailand", lat: 13.7563, lng: 100.5018 },
  { id: "chiangmai", name: "Chiang Mai, Thailand", lat: 18.7883, lng: 98.9853 },
  { id: "khonkaen", name: "Khon Kaen, Thailand", lat: 16.4322, lng: 102.8236 },
  { id: "phuket", name: "Phuket, Thailand", lat: 7.8804, lng: 98.3923 },
  { id: "hanoi", name: "Hanoi, Vietnam", lat: 21.0278, lng: 105.8342 },
  { id: "kl", name: "Kuala Lumpur, Malaysia", lat: 3.139, lng: 101.6869 },
  { id: "singapore", name: "Singapore", lat: 1.3521, lng: 103.8198 },
  { id: "jakarta", name: "Jakarta, Indonesia", lat: -6.2088, lng: 106.8456 },
  { id: "manila", name: "Manila, Philippines", lat: 14.5995, lng: 120.9842 },
  { id: "tokyo", name: "Tokyo, Japan", lat: 35.6762, lng: 139.6503 },
  { id: "seoul", name: "Seoul, South Korea", lat: 37.5665, lng: 126.978 },
  { id: "delhi", name: "Delhi, India", lat: 28.6139, lng: 77.209 },
  { id: "dubai", name: "Dubai, UAE", lat: 25.2048, lng: 55.2708 },
  { id: "london", name: "London, United Kingdom", lat: 51.5072, lng: -0.1276 },
  { id: "berlin", name: "Berlin, Germany", lat: 52.52, lng: 13.405 },
  { id: "newyork", name: "New York, United States", lat: 40.7128, lng: -74.006 },
  { id: "la", name: "Los Angeles, United States", lat: 34.0522, lng: -118.2437 },
  { id: "sydney", name: "Sydney, Australia", lat: -33.8688, lng: 151.2093 },
  { id: "saopaulo", name: "São Paulo, Brazil", lat: -23.5505, lng: -46.6333 },
];
