import type { GeocodedPlace } from "./types";

// Tiny built-in gazetteer used ONLY when Nominatim is unreachable (offline
// demos, restrictive networks). Real geocoding always runs first.

const CITIES: Array<[name: string, label: string, lat: number, lng: number]> = [
  ["new york", "New York, NY", 40.7128, -74.006],
  ["los angeles", "Los Angeles, CA", 34.0522, -118.2437],
  ["chicago", "Chicago, IL", 41.8781, -87.6298],
  ["houston", "Houston, TX", 29.7604, -95.3698],
  ["austin", "Austin, TX", 30.2672, -97.7431],
  ["nashville", "Nashville, TN", 36.1627, -86.7816],
  ["new orleans", "New Orleans, LA", 29.9511, -90.0715],
  ["miami", "Miami, FL", 25.7617, -80.1918],
  ["atlanta", "Atlanta, GA", 33.749, -84.388],
  ["denver", "Denver, CO", 39.7392, -104.9903],
  ["seattle", "Seattle, WA", 47.6062, -122.3321],
  ["portland", "Portland, OR", 45.5152, -122.6784],
  ["san francisco", "San Francisco, CA", 37.7749, -122.4194],
  ["las vegas", "Las Vegas, NV", 36.1699, -115.1398],
  ["boston", "Boston, MA", 42.3601, -71.0589],
  ["philadelphia", "Philadelphia, PA", 39.9526, -75.1652],
  ["detroit", "Detroit, MI", 42.3314, -83.0458],
  ["minneapolis", "Minneapolis, MN", 44.9778, -93.265],
  ["phoenix", "Phoenix, AZ", 33.4484, -112.074],
  ["dallas", "Dallas, TX", 32.7767, -96.797],
  ["london", "London, UK", 51.5074, -0.1278],
  ["berlin", "Berlin, Germany", 52.52, 13.405],
  ["paris", "Paris, France", 48.8566, 2.3522],
  ["amsterdam", "Amsterdam, Netherlands", 52.3676, 4.9041],
  ["dublin", "Dublin, Ireland", 53.3498, -6.2603],
  ["toronto", "Toronto, Canada", 43.6532, -79.3832],
  ["vilnius", "Vilnius, Lithuania", 54.6872, 25.2797],
  ["kaunas", "Kaunas, Lithuania", 54.8985, 23.9036],
];

export function gazetteerLookup(place: string): GeocodedPlace | null {
  const q = place.trim().toLowerCase().split(",")[0].trim();
  if (!q) return null;
  const hit = CITIES.find(([name]) => name === q || name.startsWith(q));
  return hit ? { label: hit[1], lat: hit[2], lng: hit[3] } : null;
}
