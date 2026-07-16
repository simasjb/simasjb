# Music & Restaurant Lookup — Project Plan

A web app that answers one question well: **"I'll be in _[place]_ on _[date]_ around _[time]_ — what live music is on, and where should I eat nearby?"**

The core experience is search by **place + date + time**, returning live music events (with rich musical information: artist, genre, venue, ticket links) paired with restaurants near each venue — so a user can plan a full night out ("dinner at 7, show at 9") in one screen.

---

## 1. What the app does (product definition)

### Primary user flow
1. User enters a **location** (city, neighborhood, or address), a **date**, and optionally a **time window**.
2. App shows **live music events** matching that place/date/time — concerts, gigs, DJ nights — each with:
   - Artist name, genre(s), short bio / images
   - Venue name, address, map pin
   - Start time, doors time, ticket price range, ticket link
3. For any event, the user taps **"Eat nearby"** and gets **restaurants within walking distance** of the venue, filterable by:
   - Cuisine, price level, rating
   - **Open at the right time** (e.g. open for dinner 2 hours before showtime)
4. User can flip the flow too: pick a restaurant first, then see what music is on nearby afterward.

### Secondary features (later phases)
- Save/favorite events, restaurants, and full "night out" itineraries
- "Follow" artists or genres → notified when they play near you
- Deeper musical information: setlists, discography, Spotify/Apple Music preview links
- Share an itinerary link with friends

---

## 2. Data sources (the make-or-break decision)

You are not generating this data — you're aggregating it. Choosing APIs with generous free tiers determines whether this is buildable as a solo project.

### Live music events
| Source | Cost | Notes |
|---|---|---|
| **Ticketmaster Discovery API** | Free (5,000 calls/day) | **Recommended starting point.** Search events by lat/long + radius + date range + genre. Great coverage of mid/large venues. |
| SeatGeek API | Free tier | Good supplement; overlapping coverage, includes resale. |
| Bandsintown API | Free for approved apps | Artist-centric; great for "follow this artist" features later. |
| Songkick | Restricted access | Apply later; don't block on it. |

### Musical information (artist/genre metadata)
| Source | Cost | Notes |
|---|---|---|
| **MusicBrainz** | Free, open data | Canonical artist/release metadata. |
| **Spotify Web API** | Free | Genres, popularity, images, 30-sec previews, "related artists". |
| Last.fm API | Free | Tags/genres, bios, similar artists. |
| Setlist.fm API | Free | Recent setlists — a nice differentiator later. |

### Restaurants
| Source | Cost | Notes |
|---|---|---|
| **Google Places API** | $200/mo free credit | Best data quality + **opening hours** (critical for the "open before the show" filter). |
| Yelp Fusion API | Free tier (500 calls/day) | Good ratings/reviews/categories; weaker hours data. |
| Foursquare Places | Free tier | Solid alternative. |
| OpenStreetMap / Overpass | Free, unlimited | Zero-cost fallback; patchy hours/rating data. |

### Geocoding & maps
- **Geocoding** (turning "Austin, TX" into lat/long): Google Geocoding, or free options like Nominatim (OSM) / Mapbox free tier.
- **Map display**: Leaflet + OpenStreetMap tiles (free) or Mapbox GL (free tier). Avoid Google Maps JS if watching costs.

**MVP picks: Ticketmaster (events) + Google Places (restaurants) + Spotify (music metadata) + Leaflet/OSM (maps).** All free at hobby scale, all well-documented.

---

## 3. Recommended architecture

Keep it simple and cheap; complexity can come later when real usage demands it.

```
Browser (React UI)
   │
   ▼
Next.js app  ──  API routes (server-side)
   │                 │  • hold API keys (never in the browser)
   │                 │  • call Ticketmaster / Google / Spotify
   │                 │  • merge + normalize results
   │                 ▼
   │            Cache (in-memory → Redis later)
   ▼
Postgres (Phase 2+: users, favorites, itineraries)
```

### Why this shape
- **One Next.js app** = frontend + backend in a single deployable unit. Free hosting on Vercel.
- **API routes as a proxy** are non-negotiable: third-party API keys must live server-side, and this is where you normalize different providers into one internal `Event` / `Restaurant` shape.
- **No database in the MVP.** Search results come live from the APIs. A database only becomes necessary when you add accounts/favorites (Phase 2). This removes an entire category of early work.
- **Caching matters early**: event/restaurant queries for the same city+date repeat constantly. Cache API responses for 15–60 min to stay inside free tiers.

### Internal data model (normalize early)
Define these TypeScript types on day one so swapping/adding providers later doesn't ripple through the UI:

```ts
Event      { id, name, artists[], genres[], venue, startTime, priceRange?, ticketUrl, imageUrl?, source }
Venue      { id, name, address, lat, lng }
Restaurant { id, name, cuisines[], priceLevel, rating, address, lat, lng, hours[], url, source }
Artist     { id, name, genres[], bio?, imageUrl?, spotifyUrl? }
Itinerary  { restaurant, event, dinnerTime, notes }   // Phase 2
```

### Suggested tech stack
- **Language:** TypeScript everywhere
- **Framework:** Next.js (App Router) + React
- **Styling:** Tailwind CSS
- **Maps:** Leaflet + react-leaflet, OSM tiles
- **Validation:** Zod (validate/normalize third-party API responses — they *will* surprise you)
- **Hosting:** Vercel (free tier)
- **Later:** Postgres via Supabase or Neon (both free tiers), Redis via Upstash

---

## 4. Phased roadmap

### Phase 0 — Setup (a weekend)
- Create the app repo (recommend a new repo, e.g. `simasjb/gig-and-grub` — this `simasjb/simasjb` repo is your GitHub profile README and shouldn't hold app code)
- Scaffold Next.js + TypeScript + Tailwind; deploy "hello world" to Vercel immediately
- Register API keys: Ticketmaster, Google Places, Spotify
- **Milestone:** live URL + working keys

### Phase 1 — MVP: the core search (2–4 weeks part-time)
- Search form: place + date + time window
- Geocode the place → query Ticketmaster → render event list + map
- Event detail: artist info pulled from Spotify (genres, image, preview link)
- "Eat nearby" per event: Google Places search within ~800 m of the venue, filtered to places **open before showtime**
- Server-side caching of all third-party calls
- **Milestone:** a friend can plan a real night out with it

### Phase 2 — Accounts & saving (2–3 weeks)
- Add Postgres + auth (Supabase makes both trivial)
- Save favorites; build and save an **itinerary** (restaurant + event + times)
- Shareable itinerary links
- **Milestone:** users have a reason to come back

### Phase 3 — Deeper music features
- Follow artists/genres; weekly "playing near you" email
- Second event source (SeatGeek or Bandsintown) merged behind the same `Event` type
- Setlist.fm integration, richer artist pages

### Phase 4 — Polish & scale (only if traction)
- Mobile PWA or React Native wrapper
- Reviews/notes on venues, personalization, better ranking

---

## 5. Key risks & how the plan handles them

| Risk | Mitigation |
|---|---|
| API free-tier limits | Aggressive caching from day one; Ticketmaster's 5k/day is roomy for an MVP |
| Small-venue gigs missing from Ticketmaster | Accept for MVP; add Bandsintown/SeatGeek in Phase 3 behind the normalized `Event` type |
| Restaurant hours data is wrong/missing | Google Places has the best hours data — that's why it's the pick despite the (generous) credit-based pricing |
| Provider lock-in | The internal data model + server-side proxy isolates every provider behind one interface |
| Scope creep | No database, no auth, no accounts until Phase 2 — the MVP is one search page done well |

---

## 6. Immediate next steps

1. ~~Pick a name and create the app repo~~ → **Done**: the app lives in [`gig-and-grub/`](gig-and-grub/) (move it to its own repo before deploying — this repo is your GitHub profile README)
2. Register the three API keys (Ticketmaster, Google Cloud/Places, Spotify) — each takes ~10 minutes; see `gig-and-grub/.env.example`. **This is the only step left that needs you.**
3. ~~Scaffold the Next.js app~~ → **Done**; deploy to Vercel once it's in its own repo
4. ~~Build Phase 1: geocoding → event search → event list UI → map → restaurant lookup → caching~~ → **Done** — and it runs with zero API keys (free keyless services + clearly-labelled demo event data) so you can try it immediately with `cd gig-and-grub && npm install && npm run dev`
