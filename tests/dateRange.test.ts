import { matchDay, matchRange } from "src/core/engine";
import { resolveRule } from "src/core/ruleResolver";
import type { RawEvent } from "src/types";
import { createInternationalizedAdapter } from "./fixtures/adapter";

describe("multi-day relative events", () => {
  const defenseWeek: RawEvent = {
    id: "sacred-defense-week",
    type: "relative",
    rule: { base: "fixed-date", month: 6, day: 31, durationDays: 7 },
    title: { fa: "هفته‌ی دفاع مقدس", en: "Sacred Defense Week" },
    categories: ["historical"],
    isHolidayInIran: false,
  };

  it("finds every day across a known month boundary without a year or adapter", () => {
    const dates = [{ month: 6, day: 31 }, ...[1, 2, 3, 4, 5, 6].map((day) => ({ month: 7, day }))];
    for (const { month, day } of dates) {
      expect(matchDay([defenseWeek], "jalali", month, day)).toHaveLength(1);
    }
    expect(matchDay([defenseWeek], "jalali", 6, 30)).toEqual([]);
    expect(matchDay([defenseWeek], "jalali", 7, 7)).toEqual([]);
    const matches = matchRange([defenseWeek], "jalali", 6, 1, 7, 31);
    expect(matches.map((event) => event.date)).toEqual(dates);
  });

  it("starts a seven-day range on the day after the last Tuesday", () => {
    const event: RawEvent = {
      ...defenseWeek,
      rule: {
        base: "nth-weekday-of-month",
        month: 12,
        weekday: 2,
        occurrence: "last",
        offsetDays: 1,
        durationDays: 7,
      },
    };
    const adapter = createInternationalizedAdapter();
    // The last Tuesday of December 2024 was December 31.
    expect(matchDay([event], "gregorian", 12, 31, undefined, 2024, adapter)).toEqual([]);
    const matches = matchRange([event], "gregorian", 1, 1, 1, 31, undefined, 2025, adapter);
    expect(matches.map(({ date }) => date.day)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(matchDay([event], "gregorian", 1, 8, undefined, 2025, adapter)).toEqual([]);
    expect(matchDay([event], "gregorian", 1, 1)).toEqual([]);
  });

  it("honors leap days and anchors that only exist in leap years", () => {
    const rule = { base: "fixed-date", month: 2, day: 29, durationDays: 2 } as const;
    expect(resolveRule(rule, { year: 2024 })).toEqual([
      { month: 2, day: 29 },
      { month: 3, day: 1 },
    ]);
    expect(resolveRule(rule, { year: 2025 })).toEqual([]);
  });

  it("uses the supplied Hijri adapter to find a variable month boundary", () => {
    const rule = { base: "fixed-date", month: 9, day: 29, durationDays: 2 } as const;
    const context = { calendar: "hijri", year: 1447 } as const;
    const adapter = createInternationalizedAdapter();
    expect(
      resolveRule(rule, { ...context, adapter: { ...adapter, monthLength: () => 29 } }),
    ).toEqual([
      { month: 9, day: 29 },
      { month: 10, day: 1 },
    ]);
    expect(
      resolveRule(rule, { ...context, adapter: { ...adapter, monthLength: () => 30 } }),
    ).toEqual([
      { month: 9, day: 29 },
      { month: 9, day: 30 },
    ]);
  });
});
