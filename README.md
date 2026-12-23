<div dir="ltr" align=center>

[**فارسی**](README.fa.md) / [**English**](README.md)

</div>

# 📦 persian-holidays

A unified engine for holidays and events across the Jalali (Persian), Hijri (Islamic), and Gregorian
calendars — with bilingual (Persian & English) data, official holiday categorization, and support
for fixed and rule-based dynamic events.

## ✨ Features

- **Three-calendar support in one package**: Jalali, Hijri, and Gregorian calendars
- **Complex event support**: Includes events like Easter (Gregorian) and Chaharshanbe Suri (Jalali)
- **Single-calendar imports** for smaller bundles
- **Zero dependencies**
- **Flexible adapter system** — set a global adapter once, or pass a per-call adapter directly to
  any function
- **Bilingual event titles**
- **Flexible and overlapping category filters**

## 📦 Installation

```bash
npm install persian-holidays
```

## 🚀 Usage

Import from `persian-holidays` for all three calendars. To bundle only one dataset, use
`persian-holidays/jalali`, `persian-holidays/gregorian`, or `persian-holidays/hijri` for all imports.
Each entrypoint exposes the same API. Pass the matching calendar as the first argument.

```ts
import { getEvents, getMonthEvents } from "persian-holidays";

const nowruz = getEvents("jalali", 1, 1);
const ramadan = getMonthEvents("hijri", 9, { categories: ["religious", "shia"] });
```

Fixed events and fixed-date ranges with known dates work without an adapter. Omit the year
to skip year-dependent rules. With a year, queries evaluate weekday rules across the selected
calendar and require an adapter. Configure one before calling `getYearEvents` (see below).

### Query options and results

```ts
type QueryOptions = {
  year?: number;
  categories?: CategoryType[];
  adapter?: AdapterType;
  trueHolidays?: boolean;
};

declare function getEvents(
  calendar: CalendarType,
  month: number,
  day: number,
  options?: QueryOptions,
): EventType[];
declare function getMonthEvents(
  calendar: CalendarType,
  month: number,
  options?: QueryOptions,
): EventType[];
declare function getYearEvents(
  calendar: CalendarType,
  year: number,
  options?: QueryOptions,
): EventType[];
```

- Months and days must be integers in 1–12 and 1–31 respectively. Invalid inputs throw
  `RangeError`. These bounds do not check whether a date exists in a particular year.
- `getYearEvents` uses its positional year. A per-call `adapter` overrides the global adapter.
- An omitted or empty `categories` array matches every event. Otherwise any matching category
  qualifies. `CALENDAR_TYPES` lists the calendars and `CATEGORIES` lists all valid
  `CategoryType` values, including `united_nations`, `world_health_organization`, `unesco`
  and additional organization-specific categories. Events can have multiple organizational tags.
  See the [attribution audit](docs/un-attribution-audit.md) for the complete organizational
  category list, evidence and counts.
- `trueHolidays: false` sets every returned `isHolidayInIran` flag to false and keeps all events.
  By default each event retains its recorded flag.

## Business-day calculations

Import the optional date-based helpers from the root package (all three
calendar datasets are required):

```ts
import { addBusinessDays, isBusinessDay, nextBusinessDay } from "persian-holidays";

const options = {
  weekendDays: [5, 6], // Friday and Saturday
  dateOverrides: {
    "2026-12-26": true, // exceptional working Saturday
    "2026-12-27": false, // exceptional closure
  },
};

const start = new Date("2026-12-24T00:00:00Z");
const next = nextBusinessDay(start, options);
const deadline = addBusinessDays(start, 3, options);
const previous = addBusinessDays(deadline, -1, options);
const working = isBusinessDay(deadline, options);
```

- Dates are Gregorian `Date` objects interpreted in UTC; returned dates are
  new objects at UTC midnight. The input is never mutated. Use UTC (or an
  ISO date-only string passed to `new Date`) to avoid timezone ambiguity.
- Friday (`5`) is the default weekend. Weekdays use 0 = Sunday through 6 =
  Saturday. An empty array disables weekends; all seven weekdays cannot be weekends.
- Only events flagged `isHolidayInIran` in the embedded data count as public
  holidays. Date overrides (Gregorian `YYYY-MM-DD` keys) take precedence over
  holidays and weekends: `true` means working, `false` means closed.
- `nextBusinessDay` is strictly after the input. `addBusinessDays` excludes
  the starting day, walks backwards for negative offsets, and returns the
  same UTC date for zero (even if it is closed).
- Business-day helpers use built-in `Intl` Persian and tabular Hijri
  (`islamic-tbla`) calendars with matching rule arithmetic, independently of
  the query adapter. They require a runtime supporting these calendars.
  Dates must be within Gregorian years 1–9999 and calendar-based checks
  require a positive year in each calendar. Lunar dates and exceptional
  closures can differ from actual announcements; use overrides as needed.
  Invalid or out-of-range dates and non-integer offsets throw `RangeError`.

## 📘 Event Structure

```ts
type EventType = {
  id: string;
  title: BilingualTitle; // { fa: string; en: string }
  categories: CategoryType[];
  date: DateType; // { month: number; day: number }
  isHolidayInIran: boolean;
  calendar: CalendarType;
  type: OccasionType; // "fixed" | "relative"
};
```

Month and year queries return one row per matching date. The same ID can occur on multiple dates.

## ⚙️ Adapter Configuration

### Why adapters?

The engine needs two key pieces of calendar information to compute dynamic events:

1. What is the first weekday of a given month?
2. How many days does that month have?

Instead of depending on a specific date library, this package delegates responsibility to the user
via adapters.

Any object implementing the following interface is a valid adapter:

```ts
interface AdapterType {
  firstWeekdayOfMonth(
    calendar: "jalali" | "gregorian" | "hijri",
    year: number,
    month: number,
  ): number;

  monthLength(calendar: "jalali" | "gregorian" | "hijri", year: number, month: number): number;
}
```

Weekdays run from 0 (Sunday) to 6 (Saturday). Use `clearAdapter()` to remove the global adapter.
Both `setAdapter()` and `clearAdapter()` clear cached rules. Call `clearRuleCache()` after changing
the behavior of an adapter in place.

### 🔧 Example adapter using `@internationalized/date`

```ts
import { getYearEvents, setAdapter } from "persian-holidays";
import {
  CalendarDate,
  PersianCalendar,
  IslamicUmalquraCalendar,
  GregorianCalendar,
  getDayOfWeek,
} from "@internationalized/date";

const CALENDARS = {
  jalali: new PersianCalendar(),
  hijri: new IslamicUmalquraCalendar(),
  gregorian: new GregorianCalendar(),
};

setAdapter({
  firstWeekdayOfMonth(calendar, year, month) {
    return getDayOfWeek(new CalendarDate(CALENDARS[calendar], year, month, 1), "en-US", "sun");
  },
  monthLength(calendar, year, month) {
    const cal = CALENDARS[calendar];
    return cal.getDaysInMonth(new CalendarDate(cal, year, month, 1));
  },
});

const allOf1403 = getYearEvents("jalali", 1403);
```

## 🤝 Contribution & Support

You can support its continued development by:

- Contributing to the project
- Adding missing events via Issues or PRs
- Reporting bugs or suggesting features
- Following the Karfekr website and Telegram channels

<div align="center">

[![Website](https://img.shields.io/badge/Website-karfekr.ir-orange)](https://karfekr.ir)
[![Telegram Channel](https://img.shields.io/endpoint?color=neon&label=Karfekr&style=flat-square&url=https%3A%2F%2Ftg.sumanjay.workers.dev%2Fkarfekr)](https://t.me/karfekr)

</div>
