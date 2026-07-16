import { z } from "zod";
import { cached } from "./cache";
import { gazetteerLookup } from "./gazetteer";
import type { GeocodedPlace } from "./types";

// Nominatim (OpenStreetMap) — free, no API key. Usage policy asks for a
// descriptive User-Agent and no more than 1 req/sec; results are cached for
// a day since place coordinates don't move.

const NominatimResult = z.array(
  z.object({
    display_name: z.string(),
    lat: z.string(),
    lon: z.string(),
  }),
);

export async function geocode(place: string): Promise<GeocodedPlace | null> {
  const query = place.trim();
  if (!query) return null;

  try {
    return await cached(`geocode:${query.toLowerCase()}`, 86_400, () => nominatim(query));
  } catch {
    // Nominatim unreachable (offline / restricted network): fall back to the
    // built-in city list so demos still work. A found-nothing result above
    // does NOT fall through to here — that's a real "place not found".
    return gazetteerLookup(query);
  }
}

async function nominatim(query: string): Promise<GeocodedPlace | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");

  const res = await fetch(url, {
    headers: { "User-Agent": "gig-and-grub/0.1 (music & restaurant lookup)" },
  });
  if (!res.ok) {
    throw new Error(`Geocoding failed: ${res.status}`);
  }
  const results = NominatimResult.parse(await res.json());
  if (results.length === 0) return null;

  const top = results[0];
  // Nominatim display names are long ("Austin, Travis County, Texas, ...");
  // keep the first two segments for a readable label.
  const label = top.display_name.split(", ").slice(0, 2).join(", ");
  return { label, lat: Number(top.lat), lng: Number(top.lon) };
}
