import type { GeocodedPlace, MusicEvent } from "./types";

// Demo event generator, used when TICKETMASTER_API_KEY is not configured so
// the app is fully explorable before any API keys exist. Events are
// deterministic per place+date (same search always shows the same lineup)
// and clearly flagged with source: "demo".

const ARTISTS: Array<{ name: string; genres: string[] }> = [
  { name: "The Midnight Setlist", genres: ["Indie Rock"] },
  { name: "Velvet Frequency", genres: ["Synthwave", "Electronic"] },
  { name: "Marla & The Downtown Horns", genres: ["Jazz", "Soul"] },
  { name: "Static Bloom", genres: ["Alternative", "Shoegaze"] },
  { name: "DJ Meridian", genres: ["House", "Electronic"] },
  { name: "The Copper Strings", genres: ["Folk", "Americana"] },
  { name: "Nova Cartel", genres: ["Hip-Hop"] },
  { name: "Glasshouse Choir", genres: ["Dream Pop"] },
  { name: "Rio Bravado", genres: ["Latin", "Cumbia"] },
  { name: "Iron Lantern", genres: ["Blues Rock"] },
];

const VENUE_NAMES = [
  "The Paramount Room",
  "Basement East",
  "Cloud Nine Lounge",
  "The Foundry",
  "Redbird Hall",
  "Union Stage",
  "The Velvet Note",
  "Warehouse 44",
];

const STREETS = ["Main St", "5th Ave", "Water St", "Elm St", "Market St", "Oak Ln"];
const START_HOURS = [19, 19.5, 20, 20.5, 21, 22];

// Small deterministic PRNG (mulberry32) seeded from the search inputs.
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

export function generateDemoEvents(place: GeocodedPlace, date: string): MusicEvent[] {
  const rand = seededRandom(`${place.lat.toFixed(2)},${place.lng.toFixed(2)}:${date}`);
  const count = 4 + Math.floor(rand() * 4);
  const artists = [...ARTISTS].sort(() => rand() - 0.5).slice(0, count);
  const venues = [...VENUE_NAMES].sort(() => rand() - 0.5);

  return artists
    .map((artist, i) => {
      const hour = START_HOURS[Math.floor(rand() * START_HOURS.length)];
      const h = Math.floor(hour);
      const m = hour % 1 ? 30 : 0;
      // Scatter venues within roughly 2 km of the searched location.
      const lat = place.lat + (rand() - 0.5) * 0.03;
      const lng = place.lng + (rand() - 0.5) * 0.03;
      const min = 15 + Math.floor(rand() * 20);
      return {
        id: `demo-${date}-${i}`,
        name: `${artist.name} — Live`,
        artists: [artist.name],
        genres: artist.genres,
        venue: {
          id: `demo-venue-${i}`,
          name: venues[i % venues.length],
          address: `${100 + Math.floor(rand() * 900)} ${STREETS[Math.floor(rand() * STREETS.length)]}`,
          lat,
          lng,
        },
        startTime: `${date}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`,
        priceRange: { min, max: min + 10 + Math.floor(rand() * 40), currency: "USD" },
        source: "demo" as const,
      };
    })
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}
