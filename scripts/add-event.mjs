import { randomBytes } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { dump, load } from "js-yaml";
import { CALENDARS, MAX_DAYS, VALID_CATEGORIES, validateEvent } from "./event-schema.mjs";

const terminal = createInterface({ input: process.stdin, crlfDelay: Infinity });
terminal.on("SIGINT", () => terminal.close());
const lines = terminal[Symbol.asyncIterator]();

function normalizeDigits(value) {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 15));
}

async function ask(question, valid, normalize = normalizeDigits) {
  while (true) {
    process.stdout.write(`${question} `);
    const { value, done } = await lines.next();
    if (done) throw new Error("Event entry canceled.");
    const answer = normalize(value.trim());
    if (valid(answer)) return answer;
    console.log("Invalid input. Please try again.");
  }
}

async function choose(question, values, labels = values) {
  labels.forEach((label, index) => {
    console.log(`  ${index + 1}) ${label}`);
  });
  const choice = await ask(
    question,
    (value) => /^[1-9]\d*$/.test(value) && Number(value) <= values.length,
  );
  return values[Number(choice) - 1];
}

async function askFixedDate(calendar) {
  return ask("Event date (MM-DD)?", (answer) => {
    if (!/^\d{2}-\d{2}$/.test(answer)) return false;
    const [month, day] = answer.split("-").map(Number);
    return month >= 1 && month <= 12 && day >= 1 && day <= MAX_DAYS[calendar][month - 1];
  });
}

async function askRange() {
  const offsetDays = Number(
    await ask(
      "Days after the anchor (0–366)?",
      (answer) => /^\d{1,3}$/.test(answer) && Number(answer) <= 366,
    ),
  );
  const durationDays = Number(
    await ask(
      "Total days in the event (1–366, including the first day)?",
      (answer) => /^\d{1,3}$/.test(answer) && Number(answer) >= 1 && Number(answer) <= 366,
    ),
  );
  return { durationDays, offsetDays };
}

async function askRule(calendar) {
  const bases = [
    "nth-weekday-of-month",
    "month-weekday",
    "month-end",
    "day-candidates",
    "fixed-date",
  ];
  if (calendar === "gregorian") bases.push("computus");
  const base = await choose("Which date rule?", bases);
  if (base === "computus") return { base };
  if (base === "fixed-date") {
    const [month, day] = (await askFixedDate(calendar)).split("-").map(Number);
    return { base, month, day, ...(await askRange()) };
  }

  const month = Number(
    await ask("Month number (1–12)?", (value) => /^(?:0?[1-9]|1[0-2])$/.test(value)),
  );
  if (base === "day-candidates") {
    const max = MAX_DAYS[calendar][month - 1];
    const value = await ask(`Possible days (1–${max}, separated by commas)?`, (answer) =>
      answer
        .split(",")
        .every((day) => /^\d{1,2}$/.test(day.trim()) && Number(day) >= 1 && Number(day) <= max),
    );
    return { base, month, candidates: [...new Set(value.split(",").map(Number))] };
  }

  const weekday = await choose(
    "Which day of the week?",
    [0, 1, 2, 3, 4, 5, 6],
    ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  );
  if (base === "month-end") return { base, month, weekday };

  const occurrence = await choose(
    "Which occurrence in the month?",
    ["first", "second", "third", "fourth", "last"],
    ["First", "Second", "Third", "Fourth", "Last"],
  );
  if (base === "nth-weekday-of-month") {
    const span = await ask(
      "Does the event span multiple days or start after the anchor? (y/n)",
      (value) => /^[yn]$/i.test(value),
    );
    if (span.toLowerCase() === "y")
      return { base, month, weekday, occurrence, ...(await askRange()) };
  }

  return { base, month, weekday, occurrence };
}

async function addEvent() {
  const calendar = await choose("Which calendar?", CALENDARS, [
    "Jalali (Solar Hijri)",
    "Gregorian",
    "Hijri (Islamic lunar)",
  ]);
  const type = await choose(
    "Which date type?",
    ["fixed", "relative"],
    ["Fixed", "Relative (rule-based)"],
  );
  let date;
  let destination;
  let idPrefix;

  if (type === "fixed") {
    const value = await askFixedDate(calendar);
    const [month, day] = value.split("-").map(Number);
    date = { month, day };
    destination = `${calendar}/fixed/${value.slice(0, 2)}.yml`;
    idPrefix = `${calendar}-${value}`;
  } else {
    date = { rule: await askRule(calendar) };
    destination = `${calendar}/${date.rule.base === "fixed-date" ? "multi-day" : "relative"}.yml`;
    idPrefix = `${calendar}-relative`;
  }

  const fa = await ask("Event name in Persian?", Boolean, (value) => value);
  const en = await ask("Event name in English?", Boolean, (value) => value);
  const category = await choose("Which category?", [...VALID_CATEGORIES]);
  const holiday = await ask("Is this an official holiday in Iran? (y/n)", (value) =>
    /^[yn]$/i.test(value),
  );

  const file = new URL(`../data/${destination}`, import.meta.url);
  const source = readFileSync(file, "utf8");
  const events = load(source)?.events;
  if (!Array.isArray(events)) throw new Error(`Invalid events list in data/${destination}`);

  const id = `${idPrefix}-${randomBytes(8).toString("hex")}`;
  const event = {
    id,
    type,
    ...date,
    title: { fa, en },
    categories: [category],
    isHolidayInIran: holiday.toLowerCase() === "y",
  };
  validateEvent(event, calendar, destination);
  const entry = dump([event], { lineWidth: -1 }).trimEnd().replace(/^/gm, "  ");
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  const separator = source.endsWith("\n") ? "\n" : "\n\n";
  const updated = `${separator}${entry}\n`.replace(/\n/g, newline);

  const appendedEvents = load(source + updated)?.events;
  if (!Array.isArray(appendedEvents) || appendedEvents.at(-1)?.id !== id) {
    throw new Error(`Cannot append an event to data/${destination}`);
  }
  appendFileSync(file, updated);
  console.log(`Event saved to data/${destination} (${id}).`);
}

try {
  await addEvent();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  terminal.close();
}
