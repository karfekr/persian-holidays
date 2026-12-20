import type {
  AdapterType,
  CalendarType,
  CategoryType,
  DateType,
  EventType,
  RawEvent,
  ResolverContext,
} from "../types";

import { resolveAdapter } from "./adapter";
import { resolveRule } from "./ruleResolver";

function cmpDate(aM: number, aD: number, bM: number, bD: number): number {
  return aM !== bM ? aM - bM : aD - bD;
}

function inRange(
  month: number,
  day: number,
  startMonth: number,
  startDay: number,
  endMonth: number,
  endDay: number,
): boolean {
  return (
    cmpDate(month, day, startMonth, startDay) >= 0 && cmpDate(month, day, endMonth, endDay) <= 0
  );
}

function matchesCategory(event: RawEvent, categories?: CategoryType[]): boolean {
  if (!categories || categories.length === 0) {
    return true;
  }

  return event.categories.some((c) => categories.includes(c));
}

function toEvent(
  raw: RawEvent,
  calendar: CalendarType,
  trueHolidays: boolean,
  date: DateType,
): EventType {
  return {
    id: raw.id,
    title: { ...raw.title },
    categories: [...raw.categories],
    isHolidayInIran: trueHolidays ? raw.isHolidayInIran : false,
    calendar,
    type: raw.type,
    date: { ...date },
  };
}

export function matchDay(
  rawEvents: RawEvent[],
  calendar: CalendarType,
  month: number,
  day: number,
  categories?: CategoryType[],
  year?: number,
  adapter?: AdapterType,
  trueHolidays = true,
): EventType[] {
  const results: EventType[] = [];

  for (const event of rawEvents) {
    if (!matchesCategory(event, categories)) continue;

    if (event.type === "fixed") {
      if (event.month != null && event.day != null && event.month === month && event.day === day) {
        results.push(toEvent(event, calendar, trueHolidays, { month, day }));
      }
    } else if (event.type === "relative") {
      if (event.rule == null) continue;

      const ctx: ResolverContext = {
        year,
        calendar,
        skipOnMissingYear: year == null,
        adapter: resolveAdapter(adapter),
      };

      const resolved = resolveRule(event.rule, ctx);

      for (const pt of resolved) {
        if (pt.month === month && pt.day === day) {
          results.push(toEvent(event, calendar, trueHolidays, { month: pt.month, day: pt.day }));
          break;
        }
      }
    }
  }

  return results;
}

export function matchRange(
  rawEvents: RawEvent[],
  calendar: CalendarType,
  startMonth: number,
  startDay: number,
  endMonth: number,
  endDay: number,
  categories?: CategoryType[],
  year?: number,
  adapter?: AdapterType,
  trueHolidays = true,
): EventType[] {
  if (cmpDate(startMonth, startDay, endMonth, endDay) > 0) {
    return [
      ...matchRange(
        rawEvents,
        calendar,
        startMonth,
        startDay,
        12,
        31,
        categories,
        year,
        adapter,
        trueHolidays,
      ),
      ...matchRange(
        rawEvents,
        calendar,
        1,
        1,
        endMonth,
        endDay,
        categories,
        year === undefined ? undefined : year + 1,
        adapter,
        trueHolidays,
      ),
    ];
  }
  const results: EventType[] = [];
  const seen = new Set<string>();
  for (const event of rawEvents) {
    if (seen.has(event.id) || !matchesCategory(event, categories)) continue;
    const previousCount = results.length;

    if (event.type === "fixed") {
      if (
        event.month != null &&
        event.day != null &&
        inRange(event.month, event.day, startMonth, startDay, endMonth, endDay)
      ) {
        results.push(
          toEvent(event, calendar, trueHolidays, { month: event.month, day: event.day }),
        );
      }
    } else if (event.type === "relative") {
      if (event.rule == null) continue;

      const ctx: ResolverContext = {
        year,
        calendar,
        skipOnMissingYear: year == null,
        adapter: resolveAdapter(adapter),
      };

      const resolved = resolveRule(event.rule, ctx);

      for (const pt of resolved) {
        if (inRange(pt.month, pt.day, startMonth, startDay, endMonth, endDay)) {
          results.push(toEvent(event, calendar, trueHolidays, pt));
        }
      }
    }
    if (results.length > previousCount) seen.add(event.id);
  }

  return results;
}
