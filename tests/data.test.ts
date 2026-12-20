import { resolveRule } from "src/core/ruleResolver";
import gregorian from "src/data/gregorian.json";
import hijri from "src/data/hijri.json";
import jalali from "src/data/jalali.json";
import { CALENDAR_TYPES, CATEGORIES, getEvents, getYearEvents } from "src/index";
import type { CalendarType, RawEvent } from "src/types";
import { createInternationalizedAdapter } from "./fixtures/adapter";

const data = { jalali, gregorian, hijri } as Record<CalendarType, RawEvent[]>;
const firstYear = { jalali: 1402, gregorian: 2023, hijri: 1445 };
const adapter = createInternationalizedAdapter();

it("preserves unique source event IDs and category membership", () => {
  const events = Object.values(data).flat();
  expect(new Set(events.map((event) => event.id)).size).toBe(events.length);
  for (const event of events) {
    expect(new Set(event.categories).size, event.id).toBe(event.categories.length);
  }
  for (const category of CATEGORIES) {
    expect(
      events.some((event) => event.categories.includes(category)),
      category,
    ).toBe(true);
  }
});

it("returns multi-organization observances once when several categories match", () => {
  const events = getEvents("gregorian", 6, 7, {
    categories: ["food_and_agriculture_organization", "world_health_organization"],
  });
  expect(events).toHaveLength(1);
  expect(events[0]).toMatchObject({
    id: "gregorian-06-07-b7eaf71c",
    categories: expect.arrayContaining([
      "international",
      "united_nations",
      "food_and_agriculture_organization",
      "world_health_organization",
    ]),
  });
  expect(
    getEvents("gregorian", 6, 1, { categories: ["food_and_agriculture_organization"] }),
  ).toMatchObject([
    {
      title: { en: "World Milk Day" },
      categories: ["international", "food_and_agriculture_organization"],
    },
  ]);
  const unEvents = getEvents("gregorian", 6, 1, { categories: ["united_nations"] });
  expect(unEvents.map((event) => event.title.en)).toContain("Global Day of Parents");
  expect(unEvents.map((event) => event.title.en)).not.toContain("World Milk Day");
});

it("counts distinct source events selected by organizational categories, including relative events", () => {
  for (const category of CATEGORIES) {
    const expected = data.gregorian
      .filter((event) => event.categories.includes(category))
      .map((event) => event.id)
      .sort();
    const resolved = getYearEvents("gregorian", 2024, { adapter, categories: [category] });
    expect([...new Set(resolved.map((event) => event.id))].sort(), category).toEqual(expected);
  }
});

it("applies verified attribution corrections while retaining the legacy umbrella and categories", () => {
  const environment = getEvents("gregorian", 6, 5).find(
    (event) => event.id === "gregorian-06-05-1qed7va",
  );
  expect(environment?.categories).toEqual([
    "international",
    "united_nations",
    "united_nations_environment_programme",
  ]);
  const nowruz = getEvents("gregorian", 3, 21).find(
    (event) => event.id === "gregorian-03-21-1pkrl0p",
  );
  expect(nowruz?.categories).toEqual(["international", "united_nations"]);
  const birdDays = getYearEvents("gregorian", 2024, {
    adapter,
    categories: ["convention_on_migratory_species", "aewa"],
  });
  expect(birdDays.map(({ id, date }) => ({ id, date }))).toEqual([
    { id: "gregorian-migratory-bird-day-may", date: { month: 5, day: 11 } },
    { id: "gregorian-migratory-bird-day-october", date: { month: 10, day: 12 } },
  ]);
});

it("keeps the corrected bilingual observances distinct", () => {
  const titles = (month: number, day: number) =>
    getEvents("jalali", month, day).map((e) => e.title.en);
  expect(titles(6, 4)).toEqual(expect.arrayContaining(["Shahrivaregan", "Birthday of Darab"]));
  expect(titles(8, 13)).toContain("School Student Day");
  expect(titles(9, 16)).toContain("University Student Day");
  expect(titles(10, 9)).not.toContain("Dey be Azar");
  expect(titles(9, 19)).toContain("Formation of the Supreme Council of the Cultural Revolution");
  expect(titles(9, 27)).toContain("Martyrdom of Ayatollah Dr. Mohammad Mofatteh");
  expect(titles(12, 18)).toContain(
    "Establishment of Cultural and Artistic Centers in Iran's Mosques",
  );
  for (const events of [getEvents("jalali", 9, 12), getEvents("hijri", 2, 28)]) {
    expect(new Set(events.map((e) => e.title.en)).size).toBe(events.length);
  }
});

it.each(CALENDAR_TYPES)("resolves compiled %s events across three years", (calendar) => {
  const events = data[calendar];
  expect(events.length).toBeGreaterThan(0);
  for (const event of events) {
    expect(event.title.en).not.toMatch(/\p{Script=Arabic}|\S\(/u);
    expect(event.title.fa).not.toMatch(/\p{Script=Latin}|\S\(|‌ی$/u);
    expect(event.categories.every((category) => CATEGORIES.includes(category))).toBe(true);
    if (event.type === "fixed") {
      expect(getEvents(calendar, event.month, event.day).some((e) => e.id === event.id)).toBe(true);
    }
  }
  for (let year = firstYear[calendar]; year < firstYear[calendar] + 3; year++) {
    const results = getYearEvents(calendar, year, { adapter });
    for (const event of events.filter((e) => e.type === "relative")) {
      const dates = resolveRule(event.rule, { calendar, year, adapter });
      expect(dates.length, event.id).toBeGreaterThan(0);
      expect(results.filter((e) => e.id === event.id).map((e) => e.date)).toEqual(dates);
      for (const { month, day } of dates) {
        expect(day).toBeGreaterThan(0);
        expect(day).toBeLessThanOrEqual(adapter.monthLength(calendar, year, month));
      }
    }
  }
});

it("includes both Eid al-Fitr holidays and a single Eid al-Adha across traditions", () => {
  for (const day of [1, 2]) {
    expect(getEvents("hijri", 10, day)).toContainEqual(
      expect.objectContaining({ isHolidayInIran: true }),
    );
  }
  expect(getEvents("hijri", 12, 10)).toMatchObject([
    {
      title: { en: "Eid al-Adha" },
      categories: expect.arrayContaining(["sunni", "shia"]),
      isHolidayInIran: true,
    },
  ]);
});

it.each([
  [10, 9],
  [3, 23],
])("keeps Jalali %i/%i as an observance", (month, day) => {
  const events = getEvents("jalali", month, day);
  expect(events.length).toBeGreaterThanOrEqual(2);
  expect(events.some((e) => e.isHolidayInIran)).toBe(false);
});

it("returns all sixteen days from November 25 through December 10", () => {
  const events = getYearEvents("gregorian", 2024, { adapter }).filter(
    (e) => e.id === "gregorian-11-25-e059d9c8",
  );
  expect(events).toHaveLength(16);
  expect(events[0].date).toEqual({ month: 11, day: 25 });
  expect(events.at(-1)?.date).toEqual({ month: 12, day: 10 });
});
