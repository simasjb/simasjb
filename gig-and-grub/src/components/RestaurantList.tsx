"use client";

import type { Restaurant } from "@/lib/types";

function formatDistance(m: number): string {
  return m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`;
}

export default function RestaurantList({
  restaurants,
  source,
  loading,
  error,
}: {
  restaurants: Restaurant[];
  source?: "google" | "osm" | "demo";
  loading: boolean;
  error?: string;
}) {
  if (loading) {
    return <p className="p-3 text-sm text-zinc-500">Finding restaurants nearby…</p>;
  }
  if (error) {
    return <p className="p-3 text-sm text-red-600">{error}</p>;
  }
  if (restaurants.length === 0) {
    return (
      <p className="p-3 text-sm text-zinc-500">
        No restaurants found within walking distance of this venue.
      </p>
    );
  }

  return (
    <div className="space-y-2 p-3">
      <p className="text-xs text-zinc-500">
        {restaurants.length} places within walking distance
        {source === "osm" && " (OpenStreetMap data — add a Google Places key for ratings & hours)"}
        {source === "demo" && " (sample data — restaurant services unreachable from this network)"}
      </p>
      {restaurants.map((r) => (
        <div
          key={r.id}
          className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="truncate text-sm font-semibold">
              {r.url ? (
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  {r.name} ↗
                </a>
              ) : (
                r.name
              )}
            </h4>
            <span className="flex-none text-xs text-zinc-500">{formatDistance(r.distanceM)}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-600 dark:text-zinc-400">
            {r.rating !== undefined && <span>★ {r.rating.toFixed(1)}</span>}
            {r.priceLevel !== undefined && <span>{"$".repeat(r.priceLevel)}</span>}
            {r.cuisines.slice(0, 3).map((c) => (
              <span key={c} className="capitalize">
                {c}
              </span>
            ))}
            {r.address && <span className="text-zinc-400">· {r.address}</span>}
          </div>
          {r.openingHours && (
            <p className="mt-1 truncate text-xs text-zinc-400" title={r.openingHours}>
              🕐 {r.openingHours}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
