import type { CalendarType, DatePoint, RelativeRule, ResolverContext } from "src/types";
import { resolveAdapter } from "./adapter";

export function isDateRange(rule: RelativeRule): boolean {
  return rule.base === "fixed-date" || rule.durationDays !== undefined;
}

function monthLengths(calendar: CalendarType, year: number | undefined, month: number) {
  if (calendar === "hijri" || (calendar === "jalali" && month === 12)) return [29, 30];
  if (calendar === "jalali") return [month <= 6 ? 31 : 30];
  if (month !== 2) return [[31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]];
  if (year === undefined) return [28, 29];
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return [leap ? 29 : 28];
}

export function resolveDateRange(
  rule: RelativeRule,
  ctx: ResolverContext,
  resolveAnchor: (ctx: ResolverContext) => DatePoint | undefined,
): DatePoint[] {
  const { calendar = "gregorian", year } = ctx;
  const { durationDays = 1, offsetDays = 0 } = rule;
  if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 366) {
    throw new Error("A date range requires durationDays between 1 and 366.");
  }
  if (!Number.isInteger(offsetDays) || offsetDays < 0 || offsetDays > 366) {
    throw new Error("A date range requires offsetDays between 0 and 366.");
  }

  const adapter = resolveAdapter(ctx.adapter);
  const lengthsFor = (currentYear: number | undefined, month: number) =>
    adapter && currentYear !== undefined
      ? [adapter.monthLength(calendar, currentYear, month)]
      : monthLengths(calendar, currentYear, month);
  const endOffset = offsetDays + durationDays - 1;
  // A range can spill into a later year. Check earlier anchors that could reach the query year.
  const priorYears = Math.ceil(endOffset / 354);
  const anchorYears =
    year === undefined
      ? [undefined]
      : Array.from({ length: priorYears + 1 }, (_, index) => year - index);
  const points = new Map<number, DatePoint>();

  for (const anchorYear of anchorYears) {
    const anchor = resolveAnchor({ ...ctx, adapter, year: anchorYear });
    if (!anchor) continue;

    let currentYear = anchorYear;
    let { month, day } = anchor;
    let lengths = lengthsFor(currentYear, month);
    for (let offset = 0; offset <= endOffset; offset++) {
      if (day > lengths[0]) break;
      if (offset >= offsetDays && currentYear === year) {
        points.set(month * 32 + day, { month, day });
      }
      if (day < lengths[0]) {
        day++;
      } else {
        // A variable month without calendar context has no certain next day.
        if (lengths.length > 1) break;
        day = 1;
        month = (month % 12) + 1;
        if (month === 1 && currentYear !== undefined) currentYear++;
        lengths = lengthsFor(currentYear, month);
      }
    }
  }

  return [...points.values()].sort((a, b) => a.month - b.month || a.day - b.day);
}
