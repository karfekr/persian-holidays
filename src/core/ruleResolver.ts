import {
  CALENDAR_TYPES,
  type DatePoint,
  type RelativeRule,
  type ResolverContext,
  type WeekdayRule,
} from "../types";
import { getAdapter, resolveAdapter } from "./adapter";
import { resolveDateRange } from "./dateRange";
import { cachedRule } from "./ruleCache";

export { clearRuleCache } from "./ruleCache";

function resolveComputus(
  rule: Extract<RelativeRule, { base: "computus" }>,
  ctx: ResolverContext,
): DatePoint[] {
  if (ctx.year == null) return [];
  const y = ctx.year;
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  const date = new Date(Date.UTC(y, month - 1, day + (rule.offsetDays ?? 0)));
  return [{ month: date.getUTCMonth() + 1, day: date.getUTCDate() }];
}

function resolveNthWeekdayOfMonth(rule: WeekdayRule, ctx: ResolverContext): DatePoint[] {
  const { calendar = "gregorian", year } = ctx;
  if (year == null) {
    if (ctx.skipOnMissingYear) return [];
    throw new Error(`[persian-holidays] Rule "${rule.base}" requires ctx.year.`);
  }

  const { month, weekday } = rule;
  const occurrence = rule.base === "month-end" ? "last" : (rule.occurrence ?? "first");
  if (month == null || weekday == null) {
    throw new Error(`[persian-holidays] Rule "${rule.base}" requires rule.month and rule.weekday.`);
  }
  if (!CALENDAR_TYPES.includes(calendar)) {
    throw new Error(`[persian-holidays] Unsupported calendar "${calendar}".`);
  }

  const adapter = ctx.adapter ?? getAdapter("nth-weekday-of-month");

  const firstWeekday = adapter.firstWeekdayOfMonth(calendar, year, month);
  const totalDays = adapter.monthLength(calendar, year, month);

  const matches: number[] = [];

  for (let d = 1; d <= totalDays; d++) {
    if ((firstWeekday + d - 1) % 7 === weekday) {
      matches.push(d);
    }
  }

  if (matches.length === 0) {
    throw new Error(
      `[persian-holidays] nth-weekday-of-month: weekday ${weekday} not found in ` +
        `${calendar} ${year}/${month}. Verify rule.weekday convention (0=Sun … 6=Sat).`,
    );
  }

  const occurrenceIndex =
    occurrence === "last"
      ? matches.length - 1
      : ({ first: 0, second: 1, third: 2, fourth: 3 }[occurrence] ?? 0);

  if (matches[occurrenceIndex] == null) {
    throw new Error(
      `[persian-holidays] nth-weekday-of-month: occurrence "${occurrence}" out of range ` +
        `(found ${matches.length} matching days) for ${calendar} ${year}/${month} weekday=${weekday}.`,
    );
  }

  return [{ month, day: matches[occurrenceIndex] }];
}

function resolveUncached(rule: RelativeRule, ctx: ResolverContext): DatePoint[] {
  switch (rule.base) {
    case "computus":
      return resolveComputus(rule, ctx);
    case "day-candidates":
      if (rule.month == null || !Array.isArray(rule.candidates) || rule.candidates.length === 0) {
        throw new Error(
          '[persian-holidays] Rule "day-candidates" requires rule.month and a non-empty rule.candidates array.',
        );
      }
      return [...new Set(rule.candidates)].map((day) => ({ month: rule.month, day }));
    case "fixed-date":
      if (rule.month == null || rule.day == null || rule.durationDays == null) {
        throw new Error(
          '[persian-holidays] Rule "fixed-date" requires month, day and durationDays.',
        );
      }
      return resolveDateRange(rule, ctx, () => ({ month: rule.month, day: rule.day }));
    case "nth-weekday-of-month":
    case "month-weekday":
    case "month-end":
      if (rule.durationDays !== undefined || rule.offsetDays !== undefined) {
        return resolveDateRange(
          rule,
          ctx,
          (anchorCtx) => resolveNthWeekdayOfMonth(rule, anchorCtx)[0],
        );
      }
      return resolveNthWeekdayOfMonth(rule, ctx);
    default:
      throw new Error(`[persian-holidays] Unknown rule base: "${(rule as RelativeRule).base}".`);
  }
}

export function resolveRule(rule: RelativeRule, ctx: ResolverContext = {}): DatePoint[] {
  const adapter = resolveAdapter(ctx.adapter);
  if (!adapter || ctx.year === undefined) return resolveUncached(rule, ctx);

  const key = JSON.stringify([rule, ctx.calendar ?? "gregorian", ctx.year]);
  return cachedRule(adapter, key, () => resolveUncached(rule, { ...ctx, adapter }));
}
