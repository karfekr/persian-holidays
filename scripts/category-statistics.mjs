import { VALID_CATEGORIES } from "./event-schema.mjs";

export function countCategories(events) {
  const counts = new Map();
  for (const event of events) {
    if (!Array.isArray(event.categories)) continue;
    for (const category of new Set(event.categories)) {
      if (!VALID_CATEGORIES.has(category)) continue;
      counts.set(category, (counts.get(category) ?? 0) + 1);
    }
  }
  return counts;
}
