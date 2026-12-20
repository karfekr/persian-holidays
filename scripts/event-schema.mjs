export const CALENDARS = ["jalali", "gregorian", "hijri"];

export const VALID_CATEGORIES = new Set([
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
]);

export const MAX_DAYS = {
  jalali: [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 30],
  hijri: Array(12).fill(30),
  gregorian: [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
};

const VALID_TYPES = new Set(["fixed", "relative"]);
const OCCURRENCES = new Set(["first", "second", "third", "fourth", "last"]);

function inRange(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function validateRule(rule, calendar, ctx) {
  if (!rule?.base) throw new Error(`${ctx} Relative event must have rule.base`);
  const { base, month, day, durationDays, offsetDays, weekday, occurrence, candidates } = rule;
  if (base === "computus") {
    if (
      calendar !== "gregorian" ||
      durationDays !== undefined ||
      (offsetDays !== undefined && !inRange(offsetDays, -366, 366))
    )
      throw new Error(`${ctx} Invalid Gregorian computus rule or offsetDays`);
    return;
  }
  if (!inRange(month, 1, 12)) throw new Error(`${ctx} Rule requires month between 1 and 12`);
  const maxDay = MAX_DAYS[calendar][month - 1];
  if (base === "day-candidates") {
    if (
      !Array.isArray(candidates) ||
      candidates.length === 0 ||
      candidates.some((day) => !inRange(day, 1, maxDay)) ||
      new Set(candidates).size !== candidates.length ||
      offsetDays !== undefined ||
      durationDays !== undefined
    )
      throw new Error(`${ctx} Invalid day-candidates rule`);
    return;
  }
  if ((base === "fixed-date" || durationDays !== undefined) && !inRange(durationDays, 1, 366))
    throw new Error(`${ctx} Date range requires durationDays between 1 and 366`);
  if (offsetDays !== undefined && !inRange(offsetDays, 0, 366))
    throw new Error(`${ctx} Date range requires offsetDays between 0 and 366`);
  if (base === "fixed-date") {
    if (!inRange(day, 1, maxDay)) throw new Error(`${ctx} Date range has an invalid starting day`);
    return;
  }
  if (!["nth-weekday-of-month", "month-weekday", "month-end"].includes(base))
    throw new Error(`${ctx} Unknown rule base "${base}"`);
  if (!inRange(weekday, 0, 6)) throw new Error(`${ctx} Rule requires weekday between 0 and 6`);
  if (
    occurrence !== undefined &&
    (!OCCURRENCES.has(occurrence) || (base === "month-end" && occurrence !== "last"))
  )
    throw new Error(`${ctx} Invalid weekday occurrence`);
}

export function validateEvent(event, calendar, ctx) {
  if (!event || typeof event !== "object") throw new Error(`${ctx} Event must be an object`);
  if (!event.id) throw new Error(`${ctx} Missing "id"`);
  if (!event.type) throw new Error(`${ctx} Missing "type"`);
  if (!VALID_TYPES.has(event.type)) throw new Error(`${ctx} Invalid type "${event.type}"`);
  if (
    typeof event.title?.fa !== "string" ||
    !event.title.fa.trim() ||
    typeof event.title?.en !== "string" ||
    !event.title.en.trim()
  )
    throw new Error(`${ctx} Missing title.fa or title.en`);
  if (
    /\p{Script=Arabic}/u.test(event.title.en) ||
    /\p{Script=Latin}|‌ی$/u.test(event.title.fa.trim())
  )
    throw new Error(`${ctx} Invalid script or dangling ezafe in title`);
  if (!Array.isArray(event.categories) || event.categories.length === 0)
    throw new Error(`${ctx} "categories" must be a non-empty array`);

  for (const cat of event.categories) {
    if (!VALID_CATEGORIES.has(cat)) throw new Error(`${ctx} Unknown category "${cat}"`);
  }

  if (typeof event.isHolidayInIran !== "boolean")
    throw new Error(`${ctx} "isHolidayInIran" must be boolean`);

  if (event.type === "fixed") {
    if (event.month == null || event.day == null)
      throw new Error(`${ctx} Fixed event must have month and day`);
    if (!inRange(event.month, 1, 12) || !inRange(event.day, 1, MAX_DAYS[calendar][event.month - 1]))
      throw new Error(`${ctx} Invalid fixed date for ${calendar}`);
  }
  if (event.type === "relative") validateRule(event.rule, calendar, ctx);
}
