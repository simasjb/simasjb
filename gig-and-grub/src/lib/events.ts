import { z } from "zod";
import { cached } from "./cache";
import { generateDemoEvents } from "./demo-events";
import { geocode } from "./geocode";
import type { EventSearchResult, MusicEvent } from "./types";

// Live music event search. Uses the Ticketmaster Discovery API when
// TICKETMASTER_API_KEY is set; otherwise falls back to deterministic demo
// data so the whole app works before any keys are configured.

const TmEvent = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string().optional(),
  images: z.array(z.object({ url: z.string(), width: z.number() })).optional(),
  dates: z.object({
    start: z.object({
      localDate: z.string().optional(),
      dateTime: z.string().optional(),
      localTime: z.string().optional(),
    }),
  }),
  priceRanges: z
    .array(z.object({ min: z.number(), max: z.number(), currency: z.string() }))
    .optional(),
  classifications: z
    .array(
      z.object({
        genre: z.object({ name: z.string() }).optional(),
        subGenre: z.object({ name: z.string() }).optional(),
      }),
    )
    .optional(),
  _embedded: z
    .object({
      venues: z.array(
        z.object({
          id: z.string(),
          name: z.string().optional(),
          address: z.object({ line1: z.string().optional() }).optional(),
          city: z.object({ name: z.string().optional() }).optional(),
          location: z
            .object({ latitude: z.string(), longitude: z.string() })
            .optional(),
        }),
      ),
      attractions: z.array(z.object({ name: z.string() })).optional(),
    })
    .optional(),
});

const TmResponse = z.object({
  _embedded: z.object({ events: z.array(z.unknown()) }).optional(),
});

function toMusicEvent(raw: unknown): MusicEvent | null {
  const parsed = TmEvent.safeParse(raw);
  if (!parsed.success) return null;
  const e = parsed.data;

  const venue = e._embedded?.venues?.[0];
  if (!venue?.location) return null;

  const local = e.dates.start;
  const startTime =
    local.localDate && local.localTime
      ? `${local.localDate}T${local.localTime}`
      : (local.dateTime ?? `${local.localDate}T20:00:00`);

  const genres = (e.classifications ?? [])
    .flatMap((c) => [c.genre?.name, c.subGenre?.name])
    .filter((g): g is string => Boolean(g) && g !== "Undefined" && g !== "Other");

  const image = (e.images ?? []).sort((a, b) => b.width - a.width)[0];

  return {
    id: e.id,
    name: e.name,
    artists: e._embedded?.attractions?.map((a) => a.name) ?? [],
    genres: [...new Set(genres)],
    venue: {
      id: venue.id,
      name: venue.name ?? "Unknown venue",
      address: [venue.address?.line1, venue.city?.name].filter(Boolean).join(", "),
      lat: Number(venue.location.latitude),
      lng: Number(venue.location.longitude),
    },
    startTime,
    priceRange: e.priceRanges?.[0],
    ticketUrl: e.url,
    imageUrl: image?.url,
    source: "ticketmaster",
  };
}

async function fetchTicketmasterEvents(
  apiKey: string,
  lat: number,
  lng: number,
  date: string,
): Promise<MusicEvent[]> {
  const url = new URL("https://app.ticketmaster.com/discovery/v2/events.json");
  url.searchParams.set("apikey", apiKey);
  url.searchParams.set("latlong", `${lat},${lng}`);
  url.searchParams.set("radius", "25");
  url.searchParams.set("unit", "miles");
  url.searchParams.set("classificationName", "music");
  url.searchParams.set("localStartDateTime", `${date}T00:00:00,${date}T23:59:59`);
  url.searchParams.set("size", "50");
  url.searchParams.set("sort", "date,asc");

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Ticketmaster request failed: ${res.status}`);
  }
  const body = TmResponse.parse(await res.json());
  const rawEvents = body._embedded?.events ?? [];
  return rawEvents
    .map(toMusicEvent)
    .filter((e): e is MusicEvent => e !== null)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

export interface EventSearchParams {
  place: string;
  date: string; // YYYY-MM-DD
  fromHour?: number; // 0-23, optional time-window filter
  toHour?: number;
}

export async function searchEvents(params: EventSearchParams): Promise<EventSearchResult | null> {
  const place = await geocode(params.place);
  if (!place) return null;

  const apiKey = process.env.TICKETMASTER_API_KEY;
  const cacheKey = `events:${place.lat.toFixed(3)},${place.lng.toFixed(3)}:${params.date}:${apiKey ? "tm" : "demo"}`;

  let events = await cached(cacheKey, 900, async () =>
    apiKey
      ? fetchTicketmasterEvents(apiKey, place.lat, place.lng, params.date)
      : generateDemoEvents(place, params.date),
  );

  if (params.fromHour !== undefined || params.toHour !== undefined) {
    const from = params.fromHour ?? 0;
    const to = params.toHour ?? 24;
    events = events.filter((e) => {
      const hour = new Date(e.startTime).getHours();
      return hour >= from && hour <= to;
    });
  }

  return { place, events, demo: !apiKey };
}
