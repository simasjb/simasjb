// Normalized internal data model. Every third-party provider (Ticketmaster,
// Google Places, Overpass, Spotify, ...) is mapped into these shapes inside
// src/lib, so the UI and API routes never depend on a provider's format.

export interface Venue {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}

export interface MusicEvent {
  id: string;
  name: string;
  artists: string[];
  genres: string[];
  venue: Venue;
  /** ISO 8601 date-time in the venue's local time */
  startTime: string;
  priceRange?: { min: number; max: number; currency: string };
  ticketUrl?: string;
  imageUrl?: string;
  source: "ticketmaster" | "demo";
}

export interface Restaurant {
  id: string;
  name: string;
  cuisines: string[];
  /** 1 (cheap) .. 4 (expensive), undefined when unknown */
  priceLevel?: number;
  /** 0..5, undefined when unknown */
  rating?: number;
  address: string;
  lat: number;
  lng: number;
  /** Human-readable opening hours, when the provider has them */
  openingHours?: string;
  url?: string;
  /** Metres from the search origin (usually the event venue) */
  distanceM: number;
  source: "google" | "osm" | "demo";
}

export interface ArtistInfo {
  name: string;
  genres: string[];
  imageUrl?: string;
  spotifyUrl?: string;
}

export interface GeocodedPlace {
  label: string;
  lat: number;
  lng: number;
}

export interface EventSearchResult {
  place: GeocodedPlace;
  events: MusicEvent[];
  /** True when results are generated demo data (no TICKETMASTER_API_KEY set) */
  demo: boolean;
}

export interface RestaurantSearchResult {
  restaurants: Restaurant[];
  source: "google" | "osm" | "demo";
}
