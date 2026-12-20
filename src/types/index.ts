export const CALENDAR_TYPES = ["jalali", "gregorian", "hijri"] as const;

export type CalendarType = (typeof CALENDAR_TYPES)[number];

export const CATEGORIES = [
  "government",
  "religious",
  "shia",
  "sunni",
  "ancient",
  "international",
  "historical",
  "united_nations",
  "world_health_organization",
  "unesco",
] as const;

export type CategoryType = (typeof CATEGORIES)[number];

export type DateType = { month: number; day: number };

export type OccasionType = "fixed" | "relative";

export type BilingualTitle = {
  fa: string;
  en: string;
};

export type EventType = {
  id: string;

  title: BilingualTitle;

  categories: CategoryType[];

  isHolidayInIran: boolean;

  calendar: CalendarType;

  type: OccasionType;

  date: DateType;
};

export type WeekdayRule = {
  base: "nth-weekday-of-month" | "month-weekday" | "month-end";
  month: number;
  weekday: number;
  occurrence?: "first" | "second" | "third" | "fourth" | "last";
  durationDays?: number;
  offsetDays?: number;
};

export type RelativeRule =
  | { base: "fixed-date"; month: number; day: number; durationDays: number; offsetDays?: number }
  | WeekdayRule
  | { base: "computus"; offsetDays?: number }
  | { base: "day-candidates"; month: number; candidates: number[] };

export type ResolverContext = {
  year?: number;
  calendar?: CalendarType;
  skipOnMissingYear?: boolean;
  adapter?: AdapterType;
};

export type DatePoint = DateType;

export type RawEvent = Omit<EventType, "calendar" | "type" | "date"> &
  ({ type: "fixed"; month: number; day: number } | { type: "relative"; rule: RelativeRule });

export type AdapterType = {
  firstWeekdayOfMonth: (calendar: CalendarType, year: number, month: number) => number;
  monthLength: (calendar: CalendarType, year: number, month: number) => number;
};

export type QueryOptions = {
  categories?: CategoryType[];
  year?: number;
  adapter?: AdapterType;
  trueHolidays?: boolean;
};
