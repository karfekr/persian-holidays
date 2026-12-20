import type { AdapterType, DatePoint } from "../types";

// Limit memory even for a long-lived global adapter queried over many years.
const MAX_ENTRIES = 256;
let caches = new WeakMap<AdapterType, Map<string, DatePoint[]>>();

export function clearRuleCache(): void {
  caches = new WeakMap();
}

export function cachedRule(
  adapter: AdapterType,
  key: string,
  resolve: () => DatePoint[],
): DatePoint[] {
  let cache = caches.get(adapter);
  if (!cache) {
    cache = new Map();
    caches.set(adapter, cache);
  }
  const cached = cache.get(key);
  if (cached) return cached;

  const result = resolve();
  if (cache.size >= MAX_ENTRIES) {
    const oldest = cache.keys().next();
    if (!oldest.done) cache.delete(oldest.value);
  }
  cache.set(key, result);
  return result;
}
