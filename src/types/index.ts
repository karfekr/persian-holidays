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
  "aewa",
  "cites",
  "convention_on_biological_diversity",
  "convention_on_migratory_species",
  "food_and_agriculture_organization",
  "international_civil_aviation_organization",
  "international_fund_for_agricultural_development",
  "international_labour_organization",
  "international_maritime_organization",
  "international_organization_for_migration",
  "international_plant_protection_convention",
  "international_telecommunication_union",
  "international_trade_centre",
  "office_for_the_coordination_of_humanitarian_affairs",
  "office_of_the_high_commissioner_for_human_rights",
  "un_habitat",
  "un_ohrlls",
  "un_tourism",
  "un_water",
  "un_women",
  "unaids",
  "unicef",
  "united_nations_alliance_of_civilizations",
  "united_nations_conference_on_trade_and_development",
  "united_nations_convention_to_combat_desertification",
  "united_nations_development_programme",
  "united_nations_environment_programme",
  "united_nations_forum_on_forests",
  "united_nations_high_commissioner_for_refugees",
  "united_nations_industrial_development_organization",
  "united_nations_office_for_disaster_risk_reduction",
  "united_nations_office_for_outer_space_affairs",
  "united_nations_office_on_drugs_and_crime",
  "united_nations_population_fund",
  "united_nations_volunteers",
  "universal_postal_union",
  "world_intellectual_property_organization",
  "world_meteorological_organization",
  "world_trade_organization",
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
