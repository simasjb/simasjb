"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import EventCard from "./EventCard";
import RestaurantList from "./RestaurantList";
import type { MapPin } from "./MapView";
import type {
  ArtistInfo,
  GeocodedPlace,
  MusicEvent,
  Restaurant,
} from "@/lib/types";

// Leaflet touches `window`, so the map must be client-only.
const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-xl bg-zinc-100 text-sm text-zinc-500 dark:bg-zinc-900">
      Loading map…
    </div>
  ),
});

interface EventsResponse {
  place: GeocodedPlace;
  events: MusicEvent[];
  demo: boolean;
  artistInfo: Record<string, ArtistInfo>;
}

interface RestaurantState {
  loading: boolean;
  error?: string;
  restaurants: Restaurant[];
  source?: "google" | "osm" | "demo";
}

const HOURS = Array.from({ length: 24 }, (_, h) => h);

function hourLabel(h: number): string {
  if (h === 0) return "12 AM";
  if (h < 12) return `${h} AM`;
  if (h === 12) return "12 PM";
  return `${h - 12} PM`;
}

export default function SearchPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [place, setPlace] = useState("");
  const [date, setDate] = useState(today);
  const [fromHour, setFromHour] = useState<string>("any");
  const [toHour, setToHour] = useState<string>("any");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const [results, setResults] = useState<EventsResponse>();
  const [selectedEventId, setSelectedEventId] = useState<string>();
  const [restaurantState, setRestaurantState] = useState<RestaurantState>();

  async function runSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(undefined);
    setResults(undefined);
    setSelectedEventId(undefined);
    setRestaurantState(undefined);

    try {
      const params = new URLSearchParams({ place, date });
      if (fromHour !== "any") params.set("fromHour", fromHour);
      if (toHour !== "any") params.set("toHour", toHour);

      const res = await fetch(`/api/events?${params}`);
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "Search failed");
      } else {
        setResults(body);
      }
    } catch {
      setError("Search failed — check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function toggleRestaurants(event: MusicEvent) {
    if (selectedEventId === event.id) {
      setSelectedEventId(undefined);
      setRestaurantState(undefined);
      return;
    }
    setSelectedEventId(event.id);
    setRestaurantState({ loading: true, restaurants: [] });

    try {
      const params = new URLSearchParams({
        lat: String(event.venue.lat),
        lng: String(event.venue.lng),
      });
      const res = await fetch(`/api/restaurants?${params}`);
      const body = await res.json();
      if (!res.ok) {
        setRestaurantState({ loading: false, restaurants: [], error: body.error });
      } else {
        setRestaurantState({
          loading: false,
          restaurants: body.restaurants,
          source: body.source,
        });
      }
    } catch {
      setRestaurantState({
        loading: false,
        restaurants: [],
        error: "Could not load restaurants.",
      });
    }
  }

  const selectedEvent = results?.events.find((e) => e.id === selectedEventId);

  const pins: MapPin[] = [
    ...(results?.events.map((e) => ({
      id: e.id,
      lat: e.venue.lat,
      lng: e.venue.lng,
      label: e.name,
      sublabel: `${e.venue.name} · ${new Date(e.startTime).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`,
      kind: "event" as const,
      highlighted: e.id === selectedEventId,
    })) ?? []),
    ...(restaurantState?.restaurants.map((r) => ({
      id: r.id,
      lat: r.lat,
      lng: r.lng,
      label: r.name,
      sublabel: r.address || undefined,
      kind: "restaurant" as const,
    })) ?? []),
  ];

  const mapCenter = selectedEvent
    ? { lat: selectedEvent.venue.lat, lng: selectedEvent.venue.lng }
    : results
      ? { lat: results.place.lat, lng: results.place.lng }
      : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          🎵 Gig &amp; Grub
        </h1>
        <p className="mt-1 text-zinc-600 dark:text-zinc-400">
          Find live music by place, date and time — then pick a restaurant near the venue.
        </p>
      </header>

      <form
        onSubmit={runSearch}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:grid-cols-[1fr_auto_auto_auto_auto] dark:border-zinc-800 dark:bg-zinc-900"
      >
        <input
          type="text"
          required
          placeholder="City or neighborhood, e.g. Austin, TX"
          value={place}
          onChange={(e) => setPlace(e.target.value)}
          className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-800"
        />
        <input
          type="date"
          required
          min={today}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-800"
        />
        <select
          value={fromHour}
          onChange={(e) => setFromHour(e.target.value)}
          className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-800"
          aria-label="Earliest start time"
        >
          <option value="any">From: any time</option>
          {HOURS.map((h) => (
            <option key={h} value={h}>
              From {hourLabel(h)}
            </option>
          ))}
        </select>
        <select
          value={toHour}
          onChange={(e) => setToHour(e.target.value)}
          className="rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-800"
          aria-label="Latest start time"
        >
          <option value="any">To: any time</option>
          {HOURS.map((h) => (
            <option key={h} value={h}>
              To {hourLabel(h)}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-violet-600 px-5 py-2 font-medium text-white hover:bg-violet-500 disabled:opacity-50"
        >
          {loading ? "Searching…" : "Search"}
        </button>
      </form>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-400">
          {error}
        </p>
      )}

      {results && (
        <>
          {results.demo && (
            <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
              <strong>Demo mode:</strong> these events are sample data. Set{" "}
              <code>TICKETMASTER_API_KEY</code> in <code>.env.local</code> to search real
              concerts (restaurant results are already real).
            </p>
          )}
          <p className="mt-4 text-sm text-zinc-500">
            {results.events.length} event{results.events.length === 1 ? "" : "s"} in{" "}
            <strong>{results.place.label}</strong> on {date}
          </p>

          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              {results.events.map((event) => (
                <div key={event.id}>
                  <EventCard
                    event={event}
                    artistInfo={results.artistInfo[event.artists[0] ?? ""]}
                    selected={event.id === selectedEventId}
                    onSelect={() => toggleRestaurants(event)}
                  />
                  {event.id === selectedEventId && restaurantState && (
                    <div className="mt-1 rounded-xl border border-orange-200 bg-orange-50/50 dark:border-orange-900 dark:bg-orange-950/20">
                      <RestaurantList
                        restaurants={restaurantState.restaurants}
                        source={restaurantState.source}
                        loading={restaurantState.loading}
                        error={restaurantState.error}
                      />
                    </div>
                  )}
                </div>
              ))}
              {results.events.length === 0 && (
                <p className="rounded-xl border border-zinc-200 p-6 text-center text-zinc-500 dark:border-zinc-800">
                  No events found for that place, date and time window.
                </p>
              )}
            </div>

            {mapCenter && (
              <div className="h-[420px] lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)] lg:max-h-[720px]">
                <MapView center={mapCenter} pins={pins} />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
