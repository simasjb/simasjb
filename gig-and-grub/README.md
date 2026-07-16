# 🎵 Gig & Grub

Find live music by **place, date and time** — then pick a **restaurant near the venue** to make a full night of it. Built with Next.js, TypeScript, Tailwind and Leaflet. See [`../PLAN.md`](../PLAN.md) for the full product plan and roadmap.

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000, type a city (e.g. "Austin, TX"), pick a date, and search.

**It works with zero API keys**: geocoding uses Nominatim and restaurants come from OpenStreetMap — both free and keyless. Events start in clearly-labelled **demo mode** until you add a Ticketmaster key.

## Adding API keys (each one upgrades a feature)

```bash
cp .env.example .env.local   # then fill in whichever keys you have
```

| Key | Unlocks | Where to get it |
|---|---|---|
| `TICKETMASTER_API_KEY` | Real concert search | [developer.ticketmaster.com](https://developer.ticketmaster.com) — free, 5,000 calls/day |
| `GOOGLE_PLACES_API_KEY` | Restaurant ratings, prices, opening hours | [console.cloud.google.com](https://console.cloud.google.com) — enable "Places API (New)", $200/mo free credit |
| `SPOTIFY_CLIENT_ID` + `SPOTIFY_CLIENT_SECRET` | Artist genres, images, Spotify links | [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) — free |

Restart `npm run dev` after editing `.env.local`.

## How it's structured

```
src/
  lib/types.ts        Normalized Event / Restaurant / Artist model — the UI
                      never sees a provider's raw format
  lib/geocode.ts      Place name → lat/lng (Nominatim, keyless)
  lib/events.ts       Ticketmaster Discovery API, or demo data without a key
  lib/demo-events.ts  Deterministic sample events for keyless demo mode
  lib/restaurants.ts  Google Places (with key) or OpenStreetMap Overpass (keyless)
  lib/spotify.ts      Optional artist enrichment (client-credentials flow)
  lib/cache.ts        In-memory TTL cache — keeps repeat searches inside free tiers
  app/api/events/     GET /api/events?place=&date=&fromHour=&toHour=
  app/api/restaurants/ GET /api/restaurants?lat=&lng=&radius=
  components/         Search page, event cards, restaurant list, Leaflet map
```

All third-party calls happen server-side in API routes, so keys never reach the browser, and every provider is normalized into the shared types in `lib/types.ts` — adding a new event or restaurant source later means writing one mapper, not touching the UI.

## Deploying

Push this directory to its own repo and import it into [Vercel](https://vercel.com) (free tier). Set the environment variables from `.env.local` in the Vercel project settings.
