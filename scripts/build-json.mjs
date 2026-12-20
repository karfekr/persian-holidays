import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { globSync } from "glob";
import { load as parseYaml } from "js-yaml";
import { CALENDARS, MAX_DAYS, validateEvent } from "./event-schema.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const DATA_DIR = resolve(ROOT, "data");
const OUT_DIR = resolve(ROOT, "src", "data");

const CHECK_ONLY = process.argv.includes("--check");

const ID_RE = /^(jalali|gregorian|hijri)-(\d{2})-(\d{2})-([A-Za-z0-9]+)$/;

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

  const date = event.rule?.base === "fixed-date" ? event.rule : event;
  if (date.month != null && date.month !== idMonth)
    throw new Error(`${ctx} month=${date.month} but id "${id}" says month ${idMonth}`);
  if (date.day != null && date.day !== idDay)
    throw new Error(`${ctx} day=${date.day} but id "${id}" says day ${idDay}`);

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
  const titles = new Set();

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
        const date = event.type === "fixed" ? event : event.rule;
        if (date.day !== undefined && !date.offsetDays) {
          const key = JSON.stringify([
            date.month,
            date.day,
            event.title.fa.trim(),
            event.title.en.trim(),
          ]);
          if (titles.has(key)) throw new Error(`${ctx} Duplicate bilingual title on the same date`);
          titles.add(key);
        }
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

for (const { file, data } of outputs) {
  if (CHECK_ONLY) {
    if (readFileSync(file, "utf8") !== JSON.stringify(data))
      throw new Error(`Stale ${relative(ROOT, file)}. Run pnpm build:json.`);
  } else {
    writeFileSync(file, JSON.stringify(data, null, 0));
    console.log(`  → ${relative(ROOT, file)}`);
  }
}

console.log(
  CHECK_ONLY
    ? `✓ Check passed — ${totalEvents} events.`
    : `✓ Build complete — ${totalEvents} total events compiled.`,
);
