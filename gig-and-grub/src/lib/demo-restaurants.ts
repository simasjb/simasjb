import type { Restaurant } from "./types";

// Demo restaurant generator, used ONLY when no GOOGLE_PLACES_API_KEY is set
// AND the keyless OpenStreetMap fallback is unreachable (offline demos,
// restricted networks). Deterministic per location, flagged source: "demo".

const NAMES: Array<[name: string, cuisines: string[]]> = [
  ["The Brass Spoon", ["american"]],
  ["Luna Cantina", ["mexican"]],
  ["Saffron & Smoke", ["indian", "barbecue"]],
  ["Trattoria Vico", ["italian"]],
  ["Golden Lotus", ["thai"]],
  ["Butcher & Vine", ["steakhouse", "wine bar"]],
  ["Ramen Koyo", ["japanese", "ramen"]],
  ["The Green Fig", ["vegetarian", "mediterranean"]],
  ["Bayou Social", ["cajun"]],
  ["Corner Slice Co.", ["pizza"]],
  ["Ember & Oak", ["new american"]],
  ["Café Mistral", ["french", "bistro"]],
];

const STREETS = ["Main St", "5th Ave", "Water St", "Elm St", "Market St", "Oak Ln"];

function seededRandom(seed: string): () => number {
  let h = 1779033703;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateDemoRestaurants(lat: number, lng: number): Restaurant[] {
  const rand = seededRandom(`${lat.toFixed(3)},${lng.toFixed(3)}`);
  const count = 6 + Math.floor(rand() * 5);
  const picks = [...NAMES].sort(() => rand() - 0.5).slice(0, count);

  return picks
    .map(([name, cuisines], i) => {
      const distanceM = 80 + Math.floor(rand() * 700);
      const bearing = rand() * 2 * Math.PI;
      const dLat = (distanceM / 111_320) * Math.cos(bearing);
      const dLng = (distanceM / (111_320 * Math.cos((lat * Math.PI) / 180))) * Math.sin(bearing);
      return {
        id: `demo-restaurant-${i}`,
        name,
        cuisines,
        priceLevel: 1 + Math.floor(rand() * 3),
        rating: Math.round((3.6 + rand() * 1.3) * 10) / 10,
        address: `${100 + Math.floor(rand() * 900)} ${STREETS[Math.floor(rand() * STREETS.length)]}`,
        lat: lat + dLat,
        lng: lng + dLng,
        openingHours: rand() > 0.3 ? "Mon–Sun 11:00–23:00" : "Tue–Sun 17:00–24:00",
        distanceM,
        source: "demo" as const,
      };
    })
    .sort((a, b) => a.distanceM - b.distanceM);
}
