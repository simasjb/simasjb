// Minimal in-memory TTL cache for third-party API responses. Repeated
// searches for the same place/date are common, and caching keeps us well
// inside free-tier rate limits. Swap for Redis (e.g. Upstash) when the app
// runs on more than one server instance.

interface Entry {
  value: unknown;
  expiresAt: number;
}

const store = new Map<string, Entry>();
const MAX_ENTRIES = 500;

export async function cached<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>,
): Promise<T> {
  const hit = store.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.value as T;
  }
  const value = await fetcher();
  if (store.size >= MAX_ENTRIES) {
    // Drop the oldest entries rather than growing without bound.
    const oldest = [...store.entries()]
      .sort((a, b) => a[1].expiresAt - b[1].expiresAt)
      .slice(0, MAX_ENTRIES / 5);
    for (const [k] of oldest) store.delete(k);
  }
  store.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  return value;
}
