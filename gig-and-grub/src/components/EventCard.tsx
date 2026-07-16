"use client";

import type { ArtistInfo, MusicEvent } from "@/lib/types";

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function EventCard({
  event,
  artistInfo,
  selected,
  onSelect,
}: {
  event: MusicEvent;
  artistInfo?: ArtistInfo;
  selected: boolean;
  onSelect: () => void;
}) {
  const genres = artistInfo?.genres?.length ? artistInfo.genres : event.genres;
  const imageUrl = event.imageUrl ?? artistInfo?.imageUrl;

  return (
    <div
      className={`rounded-xl border p-4 transition-colors ${
        selected
          ? "border-violet-500 bg-violet-50 dark:bg-violet-950/40"
          : "border-zinc-200 bg-white hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-900"
      }`}
    >
      <div className="flex gap-4">
        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt=""
            className="h-20 w-20 flex-none rounded-lg object-cover"
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="truncate font-semibold">{event.name}</h3>
            <span className="flex-none text-sm font-medium text-violet-600 dark:text-violet-400">
              {formatTime(event.startTime)}
            </span>
          </div>
          <p className="mt-0.5 truncate text-sm text-zinc-600 dark:text-zinc-400">
            {event.venue.name}
            {event.venue.address && ` · ${event.venue.address}`}
          </p>
          {genres.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {genres.slice(0, 4).map((g) => (
                <span
                  key={g}
                  className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs capitalize text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                >
                  {g}
                </span>
              ))}
            </div>
          )}
          <div className="mt-3 flex items-center gap-3 text-sm">
            <button
              onClick={onSelect}
              className="rounded-lg bg-orange-600 px-3 py-1.5 font-medium text-white hover:bg-orange-500"
            >
              {selected ? "Hide restaurants" : "🍽 Eat nearby"}
            </button>
            {event.priceRange && (
              <span className="text-zinc-500">
                ${event.priceRange.min}–${event.priceRange.max}
              </span>
            )}
            {event.ticketUrl && (
              <a
                href={event.ticketUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-violet-600 hover:underline dark:text-violet-400"
              >
                Tickets ↗
              </a>
            )}
            {artistInfo?.spotifyUrl && (
              <a
                href={artistInfo.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-green-600 hover:underline dark:text-green-400"
              >
                Spotify ↗
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
