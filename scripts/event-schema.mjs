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
]);

export const MAX_DAYS = {
  jalali: [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 30],
  hijri: Array(12).fill(30),
  gregorian: [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
};
