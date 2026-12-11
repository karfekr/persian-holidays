import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { globSync } from "glob";
import { load as parseYaml } from "js-yaml";
import { CALENDARS, MAX_DAYS, VALID_CATEGORIES } from "./event-schema.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DATA_DIR = resolve(ROOT, "data");
const OUT_DIR = resolve(ROOT, "src", "data");

const CHECK_ONLY = process.argv.includes("--check");

const VALID_TYPES = new Set(["fixed", "relative"]);
const ID_RE = /^(jalali|gregorian|hijri)-(\d{2})-(\d{2})-([A-Za-z0-9]+)$/;

function validateEvent(event, calendar, ctx) {
  if (!event || typeof event !== "object") throw new Error(`${ctx} Event must be an object`);
  if (!event.id) throw new Error(`${ctx} Missing "id"`);
  if (!event.type) throw new Error(`${ctx} Missing "type"`);
  if (!VALID_TYPES.has(event.type)) throw new Error(`${ctx} Invalid type "${event.type}"`);
  if (!event.title?.fa || !event.title?.en) throw new Error(`${ctx} Missing title.fa or title.en`);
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
    if (!Number.isInteger(event.month) || !Number.isInteger(event.day))
      throw new Error(`${ctx} "month" and "day" must be integers`);
  }
  if (event.type === "relative") {
    if (!event.rule?.base) throw new Error(`${ctx} Relative event must have rule.base`);
    const { base, month, day, durationDays, offsetDays, weekday, occurrence } = event.rule;
    if (base === "fixed-date" || durationDays !== undefined) {
      if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 366)
        throw new Error(`${ctx} Date range requires durationDays between 1 and 366`);
      if (
        offsetDays !== undefined &&
        (!Number.isInteger(offsetDays) || offsetDays < 0 || offsetDays > 366)
      )
        throw new Error(`${ctx} Date range requires offsetDays between 0 and 366`);
      if (!Number.isInteger(month) || month < 1 || month > 12)
        throw new Error(`${ctx} Date range requires month between 1 and 12`);
      if (base === "fixed-date") {
        if (!Number.isInteger(day) || day < 1 || day > MAX_DAYS[calendar][month - 1])
          throw new Error(`${ctx} Date range has an invalid starting day`);
      } else if (base === "nth-weekday-of-month") {
        if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6)
          throw new Error(`${ctx} Date range requires weekday between 0 and 6`);
        if (
          occurrence !== undefined &&
          !["first", "second", "third", "fourth", "last"].includes(occurrence)
        )
          throw new Error(`${ctx} Invalid date range occurrence`);
      } else {
        throw new Error(`${ctx} Rule "${base}" does not support a date range`);
      }
    }
  }
}

function validateIdConsistency(event, calendar, fileMonth, ctx) {
  const { id } = event;
  const m = String(id).match(ID_RE);

  if (!m) {
    if (event.type === "fixed")
      throw new Error(`${ctx} id "${id}" has invalid format (expected ${calendar}-MM-DD-xxxx)`);
    const idCalendar = String(id).split("-")[0];
    if (CALENDARS.includes(idCalendar) && idCalendar !== calendar)
      throw new Error(
        `${ctx} id "${id}" belongs to "${idCalendar}" but is in the "${calendar}" folder`,
      );
    return;
  }

  const [, idCalendar, mm, dd] = m;
  const idMonth = Number(mm);
  const idDay = Number(dd);

  if (idCalendar !== calendar)
    throw new Error(
      `${ctx} id "${id}" belongs to "${idCalendar}" but is in the "${calendar}" folder`,
    );

  if (event.month != null && event.month !== idMonth)
    throw new Error(`${ctx} month=${event.month} but id "${id}" says month ${idMonth}`);
  if (event.day != null && event.day !== idDay)
    throw new Error(`${ctx} day=${event.day} but id "${id}" says day ${idDay}`);

  if (fileMonth != null && fileMonth !== idMonth)
    throw new Error(
      `${ctx} id "${id}" is month ${idMonth} but lives in the month-${fileMonth} file`,
    );

  if (idMonth < 1 || idMonth > 12) throw new Error(`${ctx} invalid month ${idMonth} in id "${id}"`);
  const max = MAX_DAYS[calendar][idMonth - 1];
  if (idDay < 1 || idDay > max)
    throw new Error(`${ctx} day ${idDay} is invalid for ${calendar} month ${idMonth} (max ${max})`);
}

function compact(obj) {
  return JSON.parse(JSON.stringify(obj, (_, v) => (v == null ? undefined : v)));
}

function loadCalendarFiles(calendar) {
  const pattern = join(DATA_DIR, calendar, "**", "*.yml");
  return globSync(pattern, { windowsPathsNoEscape: true }).sort();
}

function fileMonthOf(file) {
  const m = basename(file, extname(file)).match(/^(\d{1,2})/);
  return m ? Number(m[1]) : null;
}

if (!CHECK_ONLY) mkdirSync(OUT_DIR, { recursive: true });

let totalEvents = 0;
const errors = [];
const seenIds = new Map();
const outputs = [];

for (const calendar of CALENDARS) {
  console.log(`\n📂 Processing ${calendar} ...`);

  const files = loadCalendarFiles(calendar);
  const validated = [];

  for (const file of files) {
    const rel = relative(ROOT, file).split(sep).join("/");
    const fileMonth = fileMonthOf(file);

    let raw;
    try {
      raw = parseYaml(readFileSync(file, "utf8"));
    } catch (e) {
      console.error(`  ✗ YAML error in ${rel}: ${e.message}`);
      errors.push(`${rel}: ${e.message}`);
      continue;
    }

    const events = raw?.events ?? [];
    if (!Array.isArray(events)) {
      const msg = `"events" must be array in ${rel}`;
      console.error(`  ✗ ${msg}`);
      errors.push(msg);
      continue;
    }

    events.forEach((event, i) => {
      const ctx = `[${rel}#${i + 1}${event?.id ? ` ${event.id}` : ""}]`;

      if (event?.id) {
        if (seenIds.has(event.id)) {
          const msg = `${ctx} Duplicate id "${event.id}" (first seen at ${seenIds.get(event.id)})`;
          console.error(`  ✗ ${msg}`);
          errors.push(msg);
        } else {
          seenIds.set(event.id, `${rel}#${i + 1}`);
        }
      }

      try {
        validateEvent(event, calendar, ctx);
        validateIdConsistency(event, calendar, fileMonth, ctx);
        validated.push(compact(event));
      } catch (e) {
        console.error(`  ✗ ${e.message}`);
        errors.push(e.message);
      }
    });
  }

  outputs.push({ file: resolve(OUT_DIR, `${calendar}.json`), data: validated });
  console.log(`  ✓ ${validated.length} valid events`);
  totalEvents += validated.length;
}

console.log(`\n────────────────────────────────`);

if (errors.length) {
  console.error(`\n❌ Failed with ${errors.length} error(s):`);
  for (const e of errors) console.error(`   • ${e}`);
  process.exit(1);
}

if (!CHECK_ONLY) {
  for (const { file, data } of outputs) {
    writeFileSync(file, JSON.stringify(data, null, 0));
    console.log(`  → ${relative(ROOT, file)}`);
  }
}

console.log(
  CHECK_ONLY
    ? `✓ Check passed — ${totalEvents} events.`
    : `✓ Build complete — ${totalEvents} total events compiled.`,
);
