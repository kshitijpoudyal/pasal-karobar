import { format, parseISO } from "date-fns";

import type { CalendarSystem } from "@/constants/calendar-system";
import {
  addDaysToDateKey,
  daysInAdMonth,
  eachDateKey,
  parseDateKey,
  toDateKey,
  weekdayOfDateKey,
  type DateParts,
} from "@/utils/date-key";
import {
  adDateKeyToBs,
  BS_MAX_DATE_KEY,
  BS_MIN_DATE_KEY,
  bsMonthBounds,
  bsMonthLabel,
  bsToAdDateKey,
  bsYearBounds,
  daysInBsMonth,
  formatBsMonthShort,
  type DateKeyBounds,
} from "@/utils/nepali-calendar";

/**
 * One set of calendar questions, answered in either calendar. Everything goes in
 * and comes out as A.D. date keys; "AD" is also the fallback for dates outside
 * the Nepali table.
 */

export type CalendarPeriod = "day" | "week" | "month" | "year";

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/** Nepal's week starts on Sunday; the A.D. calendar here keeps Monday. */
export function weekStartsOn(system: CalendarSystem): 0 | 1 {
  return system === "BS" ? 0 : 1;
}

export function weekdayHeaders(system: CalendarSystem): string[] {
  const start = weekStartsOn(system);
  return WEEKDAY_SHORT.map((_, i) => WEEKDAY_SHORT[(i + start) % 7]!);
}

export function calendarParts(dateKey: string, system: CalendarSystem): DateParts {
  return (system === "BS" && adDateKeyToBs(dateKey)) || parseDateKey(dateKey);
}

/** Column of this day in a week row, 0 to 6. */
export function weekColumn(dateKey: string, system: CalendarSystem): number {
  return (weekdayOfDateKey(dateKey) - weekStartsOn(system) + 7) % 7;
}

function inBsTable(dateKey: string): boolean {
  return dateKey >= BS_MIN_DATE_KEY && dateKey <= BS_MAX_DATE_KEY;
}

export function periodBounds(
  period: CalendarPeriod,
  dateKey: string,
  system: CalendarSystem,
): DateKeyBounds {
  if (period === "day") return { fromKey: dateKey, toKey: dateKey };
  if (period === "week") {
    const fromKey = addDaysToDateKey(dateKey, -weekColumn(dateKey, system));
    return { fromKey, toKey: addDaysToDateKey(fromKey, 6) };
  }

  const { year, month } = calendarParts(dateKey, system);
  if (system === "BS" && inBsTable(dateKey)) {
    const bounds = period === "month" ? bsMonthBounds(year, month) : bsYearBounds(year);
    if (bounds) return bounds;
  }
  const fromMonth = period === "month" ? month : 1;
  const toMonth = period === "month" ? month : 12;
  return {
    fromKey: toDateKey({ year, month: fromMonth, day: 1 }),
    toKey: toDateKey({ year, month: toMonth, day: daysInAdMonth(year, toMonth) }),
  };
}

/**
 * Moves by whole periods. Months and years keep the day of the month, or use the
 * last day when the target month is shorter.
 */
export function shiftPeriod(
  dateKey: string,
  period: CalendarPeriod,
  count: number,
  system: CalendarSystem,
): string {
  if (period === "day") return addDaysToDateKey(dateKey, count);
  if (period === "week") return addDaysToDateKey(dateKey, 7 * count);

  const { year, month, day } = calendarParts(dateKey, system);
  const months = year * 12 + (month - 1) + (period === "month" ? count : 12 * count);
  const target = { year: Math.floor(months / 12), month: (months % 12) + 1 };

  if (system === "BS" && inBsTable(dateKey)) {
    const length = daysInBsMonth(target.year, target.month);
    const key =
      length && bsToAdDateKey(target.year, target.month, Math.min(day, length));
    if (key) return key;
    return count < 0 ? BS_MIN_DATE_KEY : BS_MAX_DATE_KEY;
  }
  const length = daysInAdMonth(target.year, target.month);
  return toDateKey({ ...target, day: Math.min(day, length) });
}

/** Every day on the month's page, in whole weeks, with its neighbours' days. */
export function monthGrid(dateKey: string, system: CalendarSystem): string[] {
  const { fromKey, toKey } = periodBounds("month", dateKey, system);
  return eachDateKey(
    periodBounds("week", fromKey, system).fromKey,
    periodBounds("week", toKey, system).toKey,
  );
}

/** First day of each of the 12 months in this day's year. */
export function monthStartsInYear(dateKey: string, system: CalendarSystem): string[] {
  let key = periodBounds("year", dateKey, system).fromKey;
  return Array.from({ length: 12 }, () => {
    const current = key;
    key = addDaysToDateKey(periodBounds("month", key, system).toKey, 1);
    return current;
  });
}

/** Formats an A.D. date key with date-fns, whatever zone the device is in. */
export function formatAdDateKey(dateKey: string, pattern: string): string {
  return format(parseISO(`${dateKey}T12:00:00`), pattern);
}

export function formatMonthName(
  dateKey: string,
  system: CalendarSystem,
  style: "long" | "short" = "long",
): string {
  const bs = system === "BS" ? adDateKeyToBs(dateKey) : null;
  if (bs)
    return style === "long" ? bsMonthLabel(bs.month) : formatBsMonthShort(bs.month);
  return formatAdDateKey(dateKey, style === "long" ? "MMMM" : "MMM");
}

export function formatMonthYear(dateKey: string, system: CalendarSystem): string {
  return `${formatMonthName(dateKey, system)} ${calendarParts(dateKey, system).year}`;
}

/** The A.D. months a Nepali month covers, such as "Dec 2026 – Jan 2027". */
export function formatAdSpan({ fromKey, toKey }: DateKeyBounds): string {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);
  if (from.year !== to.year) {
    return `${formatAdDateKey(fromKey, "MMM yyyy")} – ${formatAdDateKey(toKey, "MMM yyyy")}`;
  }
  return `${formatAdDateKey(fromKey, "MMM")} – ${formatAdDateKey(toKey, "MMM yyyy")}`;
}
