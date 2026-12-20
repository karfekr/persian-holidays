import { jalaliSample } from "./fixtures";

beforeEach(() => vi.resetModules());

it("reports missing data and immediately reflects replacement registrations", async () => {
  const { loadCalendar, registerData } = await import("src/core/loader");
  expect(() => loadCalendar("jalali")).toThrow("persian-holidays/jalali");
  registerData("jalali", jalaliSample);
  expect(loadCalendar("jalali")).toBe(jalaliSample);
  registerData("jalali", []);
  expect(loadCalendar("jalali")).toEqual([]);
});

it.each([
  ["jalali", () => import("src/jalali")],
  ["gregorian", () => import("src/gregorian")],
  ["hijri", () => import("src/hijri")],
] as const)("registers only %s and exposes the public API", async (calendar, load) => {
  const entry = await load();
  expect(entry.CATEGORIES).toContain("religious");
  expect(entry.clearRuleCache).toBeTypeOf("function");
  for (const name of entry.CALENDAR_TYPES) {
    if (name === calendar) expect(entry.getMonthEvents(name, 1).length).toBeGreaterThan(0);
    else expect(() => entry.getMonthEvents(name, 1)).toThrow("No data registered");
  }
});
