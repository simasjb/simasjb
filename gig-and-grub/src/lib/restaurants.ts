import { z } from "zod";
import { cached } from "./cache";
import { generateDemoRestaurants } from "./demo-restaurants";
import type { Restaurant, RestaurantSearchResult } from "./types";

// Restaurant lookup near a point (usually an event venue). Uses the Google
// Places API when GOOGLE_PLACES_API_KEY is set (best data quality, real
// opening hours); otherwise falls back to OpenStreetMap's Overpass API,
// which is free and keyless but has patchier metadata.

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

// --- Google Places (new Places API v1) ---

const GooglePlace = z.object({
  id: z.string(),
  displayName: z.object({ text: z.string() }),
  formattedAddress: z.string().optional(),
  location: z.object({ latitude: z.number(), longitude: z.number() }),
  rating: z.number().optional(),
  priceLevel: z.string().optional(),
  types: z.array(z.string()).optional(),
  websiteUri: z.string().optional(),
  googleMapsUri: z.string().optional(),
  regularOpeningHours: z
    .object({ weekdayDescriptions: z.array(z.string()).optional() })
    .optional(),
});

const GoogleResponse = z.object({ places: z.array(z.unknown()).optional() });

const GOOGLE_PRICE_LEVELS: Record<string, number> = {
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

async function fetchGoogleRestaurants(
  apiKey: string,
  lat: number,
  lng: number,
  radiusM: number,
): Promise<Restaurant[]> {
  const res = await fetch("https://places.googleapis.com/v1/places:searchNearby", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": [
        "places.id",
        "places.displayName",
        "places.formattedAddress",
        "places.location",
        "places.rating",
        "places.priceLevel",
        "places.types",
        "places.websiteUri",
        "places.googleMapsUri",
        "places.regularOpeningHours.weekdayDescriptions",
      ].join(","),
    },
    body: JSON.stringify({
      includedTypes: ["restaurant"],
      maxResultCount: 20,
      locationRestriction: {
        circle: { center: { latitude: lat, longitude: lng }, radius: radiusM },
      },
      rankPreference: "POPULARITY",
    }),
  });
  if (!res.ok) {
    throw new Error(`Google Places request failed: ${res.status}`);
  }
  const body = GoogleResponse.parse(await res.json());

  return (body.places ?? []).flatMap((raw) => {
    const parsed = GooglePlace.safeParse(raw);
    if (!parsed.success) return [];
    const p = parsed.data;
    const cuisines = (p.types ?? [])
      .filter((t) => t.endsWith("_restaurant"))
      .map((t) => t.replace(/_restaurant$/, "").replace(/_/g, " "));
    return [
      {
        id: p.id,
        name: p.displayName.text,
        cuisines,
        priceLevel: p.priceLevel ? GOOGLE_PRICE_LEVELS[p.priceLevel] : undefined,
        rating: p.rating,
        address: p.formattedAddress ?? "",
        lat: p.location.latitude,
        lng: p.location.longitude,
        openingHours: p.regularOpeningHours?.weekdayDescriptions?.join("; "),
        url: p.websiteUri ?? p.googleMapsUri,
        distanceM: haversineMeters(lat, lng, p.location.latitude, p.location.longitude),
        source: "google" as const,
      },
    ];
  });
}

// --- OpenStreetMap Overpass fallback ---

const OverpassResponse = z.object({
  elements: z.array(
    z.object({
      type: z.string(),
      id: z.number(),
      lat: z.number().optional(),
      lon: z.number().optional(),
      center: z.object({ lat: z.number(), lon: z.number() }).optional(),
      tags: z.record(z.string(), z.string()).optional(),
    }),
  ),
});

async function fetchOsmRestaurants(
  lat: number,
  lng: number,
  radiusM: number,
): Promise<Restaurant[]> {
  const query = `
    [out:json][timeout:15];
    nwr["amenity"~"^(restaurant|bar|pub|cafe)$"](around:${radiusM},${lat},${lng});
    out center 40;
  `;
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!res.ok) {
    throw new Error(`Overpass request failed: ${res.status}`);
  }
  const body = OverpassResponse.parse(await res.json());

  return body.elements.flatMap((el) => {
    const tags = el.tags ?? {};
    const plat = el.lat ?? el.center?.lat;
    const plng = el.lon ?? el.center?.lon;
    if (!tags.name || plat === undefined || plng === undefined) return [];

    const address = [
      [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" "),
      tags["addr:city"],
    ]
      .filter(Boolean)
      .join(", ");

    return [
      {
        id: `osm-${el.type}-${el.id}`,
        name: tags.name,
        cuisines: tags.cuisine ? tags.cuisine.split(";").map((c) => c.replace(/_/g, " ")) : [],
        address,
        lat: plat,
        lng: plng,
        openingHours: tags.opening_hours,
        url: tags.website,
        distanceM: haversineMeters(lat, lng, plat, plng),
        source: "osm" as const,
      },
    ];
  });
}

export async function searchRestaurants(
  lat: number,
  lng: number,
  radiusM = 800,
): Promise<RestaurantSearchResult> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  const provider = apiKey ? "google" : "osm";
  const cacheKey = `restaurants:${provider}:${lat.toFixed(4)},${lng.toFixed(4)}:${radiusM}`;

  try {
    const restaurants = await cached(cacheKey, 3600, async () => {
      const results = apiKey
        ? await fetchGoogleRestaurants(apiKey, lat, lng, radiusM)
        : await fetchOsmRestaurants(lat, lng, radiusM);
      return results.sort((a, b) => a.distanceM - b.distanceM).slice(0, 20);
    });
    return { restaurants, source: provider };
  } catch (err) {
    // With a configured Google key, failures are real errors the user should
    // see. Keyless mode falls back to demo data when OSM is unreachable
    // (offline demos, restricted networks) so the app stays explorable.
    if (apiKey) throw err;
    return { restaurants: generateDemoRestaurants(lat, lng), source: "demo" };
  }
}
