import { expect, it } from "vitest";
import { validateEvent } from "../scripts/event-schema.mjs";

const event = {
  id: "gregorian-example",
  type: "relative",
  title: { fa: "نمونه", en: "Example" },
  categories: ["religious"],
  isHolidayInIran: false,
};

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
