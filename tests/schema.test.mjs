import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { countCategories } from "../scripts/category-statistics.mjs";
import { VALID_CATEGORIES, validateEvent } from "../scripts/event-schema.mjs";
import { CATEGORIES } from "../src/types/index.ts";

const event = {
  id: "gregorian-example",
  type: "relative",
  title: { fa: "نمونه", en: "Example" },
  categories: ["religious"],
  isHolidayInIran: false,
};

it("keeps the source validator and public category list in sync", () => {
  expect([...VALID_CATEGORIES]).toEqual([...CATEGORIES]);
  expect(CATEGORIES).toEqual(
    expect.arrayContaining([
      "government",
      "religious",
      "shia",
      "sunni",
      "ancient",
      "international",
      "historical",
      "united_nations",
      "world_health_organization",
      "unesco",
    ]),
  );
  expect(() =>
    validateEvent(
      { ...event, categories: [...CATEGORIES], rule: { base: "computus" } },
      "gregorian",
      "test",
    ),
  ).not.toThrow();
  expect(() =>
    validateEvent(
      { ...event, categories: ["unknown_agency"], rule: { base: "computus" } },
      "gregorian",
      "test",
    ),
  ).toThrow(/Unknown category/);
});

it("includes every public category in release statistics and counts shared events in each", () => {
  const events = ["jalali", "gregorian", "hijri"].flatMap((calendar) =>
    JSON.parse(readFileSync(new URL(`../src/data/${calendar}.json`, import.meta.url), "utf8")),
  );
  const counts = countCategories(events);
  expect([...counts.keys()].sort()).toEqual([...CATEGORIES].sort());
  for (const category of CATEGORIES) {
    expect(counts.get(category)).toBe(
      events.filter((event) => event.categories.includes(category)).length,
    );
  }
  expect(
    countCategories([
      {
        categories: [
          "united_nations",
          "food_and_agriculture_organization",
          "world_health_organization",
        ],
      },
      { categories: ["food_and_agriculture_organization", "food_and_agriculture_organization"] },
    ]),
  ).toEqual(
    new Map([
      ["united_nations", 1],
      ["food_and_agriculture_organization", 2],
      ["world_health_organization", 1],
    ]),
  );
});

it.each([
  { base: "unknown", month: 1 },
  { base: "computus", offsetDays: 0.5 },
  { base: "computus", durationDays: 2 },
  { base: "nth-weekday-of-month", month: 0, weekday: 0 },
  { base: "month-weekday", month: 1, weekday: 7 },
  { base: "month-end", month: 1, weekday: 1, occurrence: "first" },
  { base: "day-candidates", month: 2, candidates: [30] },
  { base: "day-candidates", month: 2, candidates: [] },
  { base: "fixed-date", month: 1, day: 1, durationDays: 0 },
])("rejects malformed $base rules", (rule) => {
  expect(() => validateEvent({ ...event, rule }, "gregorian", "test")).toThrow();
});

it("allows negative Gregorian computus offsets and rejects mismatched calendars and scripts", () => {
  const example = { ...event, rule: { base: "computus", offsetDays: -2 } };
  expect(() => validateEvent(example, "gregorian", "test")).not.toThrow();
  expect(() => validateEvent(example, "jalali", "test")).toThrow(/computus/);
  expect(() =>
    validateEvent({ ...example, title: { fa: "نمونه", en: "Example نمونه" } }, "gregorian", "test"),
  ).toThrow(/script/);
});
