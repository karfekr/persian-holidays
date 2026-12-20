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
