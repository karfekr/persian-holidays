import type { CalendarType, EventType, QueryOptions } from "../types";

import { resolveAdapter } from "./adapter";
import { matchDay, matchRange } from "./engine";
import { loadCalendar } from "./loader";

function validateDatePart(name: "month" | "day", value: number, max: number): void {
  if (!Number.isInteger(value) || value < 1 || value > max) {
    throw new RangeError(`[persian-holidays] ${name} must be an integer between 1 and ${max}.`);
  }
}

export function getEvents(
  calendar: CalendarType,
  month: number,
  day: number,
  options?: QueryOptions,
): EventType[] {
  validateDatePart("month", month, 12);
  validateDatePart("day", day, 31);
  const raw = loadCalendar(calendar);
  const adapter = resolveAdapter(options?.adapter);

  return matchDay(
    raw,
    calendar,
    month,
    day,
    options?.categories,
    options?.year,
    adapter,
    options?.trueHolidays ?? true,
  );
}

export function getMonthEvents(
  calendar: CalendarType,
  month: number,
  options?: QueryOptions,
): EventType[] {
  validateDatePart("month", month, 12);
  const raw = loadCalendar(calendar);
  const adapter = resolveAdapter(options?.adapter);
  const year = options?.year;
  const lastDay = adapter && year !== undefined ? adapter.monthLength(calendar, year, month) : 31;

  return matchRange(
    raw,
    calendar,
    month,
    1,
    month,
    lastDay,
    options?.categories,
    year,
    adapter,
    options?.trueHolidays ?? true,
  );
}

export function getYearEvents(
  calendar: CalendarType,
  year: number,
  options?: QueryOptions,
): EventType[] {
  const raw = loadCalendar(calendar);
  const adapter = resolveAdapter(options?.adapter);
  const lastDay = adapter ? adapter.monthLength(calendar, year, 12) : 31;

  return matchRange(
    raw,
    calendar,
    1,
    1,
    12,
    lastDay,
    options?.categories,
    year,
    adapter,
    options?.trueHolidays ?? true,
  );
}
