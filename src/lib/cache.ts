import "server-only";
import { isDatabaseConfigured } from "@/lib/db";

export type CacheTag =
  | "site-settings"
  | "puppies"
  | "parents"
  | "litters"
  | "testimonials"
  | "inquiries"
  | "placements"
  | "media"
  | "emails"
  | "admin-dashboard";

interface CacheEntry {
  value: unknown;
  freshUntil: number;
  staleUntil: number;
  tags: CacheTag[];
}

const globalForCache = globalThis as unknown as {
  __chichiReadCache?: Map<string, CacheEntry>;
  __chichiInflight?: Map<string, Promise<unknown>>;
  __chichiCacheGen?: number;
};

function getStore() {
  if (!globalForCache.__chichiReadCache) {
    globalForCache.__chichiReadCache = new Map();
  }
  return globalForCache.__chichiReadCache;
}

function getInflight() {
  if (!globalForCache.__chichiInflight) {
    globalForCache.__chichiInflight = new Map();
  }
  return globalForCache.__chichiInflight;
}

function getGeneration(): number {
  return globalForCache.__chichiCacheGen ?? 0;
}

function bumpGeneration(): void {
  globalForCache.__chichiCacheGen = (globalForCache.__chichiCacheGen ?? 0) + 1;
}

/**
 * Stale-While-Revalidate (SWR) server read cache with in-flight promise coalescing,
 * generation-guarded writes, and immediate write-through tag invalidation.
 * - Fresh window (`ttlMs`): serves instantly in <1ms with 0 DB roundtrips.
 * - Stale window (`staleMs`, default 5 min): serves instantly in <1ms AND refreshes silently
 *   in the background so users never experience periodic revalidation pauses.
 * - Any mutation calls `invalidateCacheTags()` / `invalidateAllAppCaches()`, bumping the
 *   cache generation so pre-mutation in-flight fetches can never overwrite fresh state.
 */
export async function cachedServerRead<T>(
  key: string,
  options: { ttlMs: number; staleMs?: number; tags: CacheTag[] },
  fetcher: () => Promise<T>
): Promise<T> {
  if (!isDatabaseConfigured() || process.env.NODE_ENV === "test") {
    return fetcher();
  }

  const store = getStore();
  const inflight = getInflight();
  const now = Date.now();
  const staleWindow = options.staleMs ?? 300_000;

  const triggerRefresh = (): Promise<T> => {
    const existingPending = inflight.get(key);
    if (existingPending) return existingPending as Promise<T>;

    const startedGen = getGeneration();
    const promise = fetcher()
      .then((result) => {
        // Only cache if no invalidation occurred while this query was in flight
        if (getGeneration() === startedGen) {
          const doneAt = Date.now();
          store.set(key, {
            value: result,
            freshUntil: doneAt + options.ttlMs,
            staleUntil: doneAt + options.ttlMs + staleWindow,
            tags: options.tags,
          });
        }
        return result;
      })
      .finally(() => {
        if (inflight.get(key) === promise) {
          inflight.delete(key);
        }
      });

    inflight.set(key, promise);
    return promise;
  };

  const existing = store.get(key);
  if (existing) {
    if (existing.freshUntil > now) {
      return existing.value as T;
    }
    if (existing.staleUntil > now) {
      // Serve immediately and revalidate silently in background
      void triggerRefresh().catch(() => {});
      return existing.value as T;
    }
  }

  return triggerRefresh();
}

export function invalidateCacheTags(...tags: CacheTag[]): void {
  bumpGeneration();
  const store = getStore();
  const inflight = getInflight();
  inflight.clear();
  if (tags.length === 0) {
    store.clear();
    return;
  }
  const tagSet = new Set(tags);
  for (const [key, entry] of store.entries()) {
    if (entry.tags.some((t) => tagSet.has(t))) {
      store.delete(key);
    }
  }
}

export function invalidateAllAppCaches(): void {
  bumpGeneration();
  getStore().clear();
  getInflight().clear();
}
