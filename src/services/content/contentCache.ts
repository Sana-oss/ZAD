/**
 * Persistent JSON store on the Cache API. Unlike localStorage it has room for
 * whole translations and cannot crowd out the user's settings.
 * public/sw.js must keep this cache when it activates.
 */
const CACHE_NAME = 'zad-content-v1';
const keyUrl = (key: string) => `https://content.zad.invalid/${encodeURIComponent(key)}`;

export interface CachedValue<T> {
  savedAt: number;
  data: T;
}

const memory = new Map<string, CachedValue<unknown>>();

export async function readCache<T>(key: string): Promise<CachedValue<T> | null> {
  const hit = memory.get(key);
  if (hit) return hit as CachedValue<T>;
  try {
    const res = await (await caches.open(CACHE_NAME)).match(keyUrl(key));
    if (!res) return null;
    const value = (await res.json()) as CachedValue<T>;
    memory.set(key, value);
    return value;
  } catch {
    return null; // Cache API unavailable (insecure context, private mode)
  }
}

export async function writeCache<T>(key: string, data: T): Promise<void> {
  const value: CachedValue<T> = { savedAt: Date.now(), data };
  memory.set(key, value);
  try {
    await (await caches.open(CACHE_NAME)).put(
      keyUrl(key),
      new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json' } })
    );
  } catch (err) {
    console.warn('Content cache write failed:', err);
  }
}

/** Deletes every saved value whose key starts with the prefix. */
export async function removeCached(prefix: string): Promise<void> {
  try {
    const cache = await caches.open(CACHE_NAME);
    const start = keyUrl(prefix);
    for (const request of await cache.keys()) {
      if (request.url.startsWith(start)) await cache.delete(request);
    }
  } catch {
    // Cache API unavailable: nothing to clean
  }
}
