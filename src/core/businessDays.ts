import { type AdapterType, CALENDAR_TYPES, type CalendarType } from "../types";
import { getEvents } from "./query";

const DAY_MS = 86_400_000;

export type BusinessDayOptions = {
  /** Weekdays closed for business (0 = Sunday, 6 = Saturday). Defaults to Friday. */
  weekendDays?: readonly number[];
  /** Gregorian YYYY-MM-DD dates mapped to true (working) or false (closed). */
  dateOverrides?: Readonly<Record<string, boolean>>;
};

type CalendarDate = { year: number; month: number; day: number };

const calendarNames = {
  gregorian: "gregory",
  jalali: "persian",
  hijri: "islamic-tbla",
} as const;
const formatters = new Map<CalendarType, Intl.DateTimeFormat>();

function calendarDate(calendar: CalendarType, date: Date): CalendarDate {
  if (calendar === "gregorian") {
    return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
  }
  let formatter = formatters.get(calendar);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      calendar: calendarNames[calendar],
      numberingSystem: "latn",
      timeZone: "UTC",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    if (formatter.resolvedOptions().calendar !== calendarNames[calendar]) {
      throw new RangeError(`Unsupported calendar: ${calendarNames[calendar]}`);
    }
    formatters.set(calendar, formatter);
  }
  const parts = formatter.formatToParts(date);
  const number = (part: string) => Number(parts.find(({ type }) => type === part)?.value);
  return { year: number("year"), month: number("month"), day: number("day") };
}

// Find a calendar month boundary in Gregorian UTC days. Using the same conversion
// for both queries and adapter arithmetic prevents mixing Hijri conventions.
function monthStart(calendar: CalendarType, year: number, month: number): number {
  const target = year * 12 + month - 1;
  let low = Math.floor(new Date("0001-01-01T00:00:00Z").getTime() / DAY_MS);
  let high = Math.floor(Date.UTC(10001, 0, 1) / DAY_MS);
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    const value = calendarDate(calendar, new Date(mid * DAY_MS));
    if (value.year * 12 + value.month - 1 < target) low = mid + 1;
    else high = mid;
  }
  return low;
}

const adapter: AdapterType = {
  firstWeekdayOfMonth(calendar, year, month) {
    return new Date(monthStart(calendar, year, month) * DAY_MS).getUTCDay();
  },
  monthLength(calendar, year, month) {
    const next =
      month === 12 ? monthStart(calendar, year + 1, 1) : monthStart(calendar, year, month + 1);
    return next - monthStart(calendar, year, month);
  },
};

function utcDate(date: Date): Date {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new RangeError("A valid Date is required.");
  }
  const year = date.getUTCFullYear();
  if (year < 1 || year > 9999) throw new RangeError("Date year must be between 1 and 9999.");
  return new Date(Math.floor(date.getTime() / DAY_MS) * DAY_MS);
}

function businessDayPredicate(options: BusinessDayOptions): (date: Date) => boolean {
  const weekends = new Set(options.weekendDays ?? [5]);
  if (
    [...weekends].some((day) => !Number.isInteger(day) || day < 0 || day > 6) ||
    weekends.size === 7
  ) {
    throw new RangeError(
      "Weekend days must be valid weekdays and leave at least one working weekday.",
    );
  }

  const overrides = new Map(Object.entries(options.dateOverrides ?? {}));
  for (const [key, working] of overrides) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(key) ||
      typeof working !== "boolean" ||
      utcDate(new Date(`${key}T00:00:00Z`))
        .toISOString()
        .slice(0, 10) !== key
    ) {
      throw new RangeError("Date overrides must map valid YYYY-MM-DD dates to booleans.");
    }
  }

  return (date) => {
    const override = overrides.get(date.toISOString().slice(0, 10));
    if (override !== undefined) return override;
    if (weekends.has(date.getUTCDay())) return false;

    return !CALENDAR_TYPES.some((calendar) => {
      const { year, month, day } = calendarDate(calendar, date);
      if (year < 1) throw new RangeError("Date predates the supported calendar era.");
      return getEvents(calendar, month, day, { year, adapter }).some(
        (event) => event.isHolidayInIran,
      );
    });
  };
}

/** Returns whether the UTC Gregorian date is a working day. */
export function isBusinessDay(date: Date, options: BusinessDayOptions = {}): boolean {
  return businessDayPredicate(options)(utcDate(date));
}

/** Returns the first business day strictly after the input UTC date. */
export function nextBusinessDay(date: Date, options: BusinessDayOptions = {}): Date {
  return addBusinessDays(date, 1, options);
}

/** Moves by business days, excluding the starting date. Zero returns the same UTC date. */
export function addBusinessDays(date: Date, days: number, options: BusinessDayOptions = {}): Date {
  if (!Number.isSafeInteger(days)) throw new RangeError("Business days must be a safe integer.");
  let result = utcDate(date);
  const isWorking = businessDayPredicate(options);
  const direction = Math.sign(days);
  while (days !== 0) {
    result = utcDate(new Date(result.getTime() + direction * DAY_MS));
    if (isWorking(result)) days -= direction;
  }
  return result;
}
