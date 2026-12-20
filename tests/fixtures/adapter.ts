import {
  CalendarDate,
  GregorianCalendar,
  getDayOfWeek,
  IslamicUmalquraCalendar,
  PersianCalendar,
} from "@internationalized/date";
import type { AdapterType } from "src/types";

const CALENDARS = {
  jalali: new PersianCalendar(),
  hijri: new IslamicUmalquraCalendar(),
  gregorian: new GregorianCalendar(),
};

export function createInternationalizedAdapter(): AdapterType {
  return {
    firstWeekdayOfMonth(calendar, year, month) {
      return getDayOfWeek(new CalendarDate(CALENDARS[calendar], year, month, 1), "en-US", "sun");
    },
    monthLength(calendar, year, month) {
      const cal = CALENDARS[calendar];
      return cal.getDaysInMonth(new CalendarDate(cal, year, month, 1));
    },
  };
}
