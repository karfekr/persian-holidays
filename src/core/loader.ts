import type { CalendarType, RawEvent } from "../types";

const data = new Map<CalendarType, RawEvent[]>();

export function loadCalendar(calendar: CalendarType): RawEvent[] {
  const events = data.get(calendar);
  if (!events) {
    throw new Error(
      `[persian-holidays] No data registered for calendar "${calendar}". ` +
        `Import from "persian-holidays/${calendar}"`,
    );
  }
  return events;
}

export function registerData(calendar: CalendarType, events: RawEvent[]): void {
  data.set(calendar, events);
}
