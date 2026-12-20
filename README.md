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
  qualifies. `CALENDAR_TYPES` lists the calendars and `CATEGORIES` lists the valid `CategoryType` values
  (`government`, `religious`, `shia`, `sunni`, `ancient`, `international`, `historical`,
  `united_nations`, `world_health_organization`, `unesco`).
- `trueHolidays: false` sets every returned `isHolidayInIran` flag to false and keeps all events.
  By default each event retains its recorded flag.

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

Run `pnpm run add:event` to add an event. Select the calendar and enter a fixed date as `MM-DD` or choose a relative date rule. Enter both titles, select a category by number, and answer `y` or `n` for official holiday status in Iran. The script saves the event in the corresponding YAML file under `data/`.

### Multi-day events

Define the event once as `type: relative`. For a known start date, use `base: fixed-date` with
`month`, `day`, and `durationDays`. The duration includes the first day. For example, a week
starting February 1 uses this rule.

```yaml
rule:
  base: fixed-date
  month: 2
  day: 1
  durationDays: 7
```

For the seven days following the first Tuesday in May, use a weekday anchor with an offset.

```yaml
rule:
  base: nth-weekday-of-month
  month: 5
  weekday: 2
  occurrence: first
  offsetDays: 1
  durationDays: 7
```

The optional offset defaults to zero. Weekday anchors require a year and adapter. For a fixed
anchor, pass a year when crossing a variable month, with an adapter for variable Jalali or Hijri
months. Without that context, queries return the dates that are known before the variable boundary.
Run `pnpm build:json` after editing YAML to refresh the compiled data.

You can support its continued development by:

- Contributing to the project
- Adding missing events via Issues or PRs
- Reporting bugs or suggesting features
- Following the Karfekr website and Telegram channels

<div align="center">

[![Website](https://img.shields.io/badge/Website-karfekr.ir-orange)](https://karfekr.ir)
[![Telegram Channel](https://img.shields.io/endpoint?color=neon&label=Karfekr&style=flat-square&url=https%3A%2F%2Ftg.sumanjay.workers.dev%2Fkarfekr)](https://t.me/karfekr)

</div>
