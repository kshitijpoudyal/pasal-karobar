import {
  BS_EPOCH_DATE_KEY,
  BS_FIRST_YEAR,
  BS_MONTH_LENGTHS,
} from "@/constants/bs-month-lengths";
import { BS_MONTH_LABELS, BS_MONTH_SHORT_LABELS } from "@/constants/calendar-system";
import {
  dateKeyFromDayNumber,
  dayNumberOf,
  weekdayOfDateKey,
  type DateParts,
} from "@/utils/date-key";

export type BsDateParts = DateParts;

export type DateKeyBounds = {
  fromKey: string;
  toKey: string;
};

const WEEKDAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

/** Day number of 1 Baisakh for every year in the table, plus the year after it. */
const YEAR_STARTS = BS_MONTH_LENGTHS.reduce<number[]>(
  (starts, months) => {
    starts.push(starts.at(-1)! + months.reduce((sum, days) => sum + days, 0));
    return starts;
  },
  [dayNumberOf(BS_EPOCH_DATE_KEY)],
);

export const BS_MIN_DATE_KEY = BS_EPOCH_DATE_KEY;
export const BS_MAX_DATE_KEY = dateKeyFromDayNumber(YEAR_STARTS.at(-1)! - 1);

function yearIndexOfDayNumber(dayNumber: number): number {
  // Years start about 365.25 days apart, so the estimate is off by one at most.
  let index = Math.floor((dayNumber - YEAR_STARTS[0]!) / 365.2425);
  if (index > 0 && YEAR_STARTS[index]! > dayNumber) index -= 1;
  else if (YEAR_STARTS[index + 1]! <= dayNumber) index += 1;
  return index;
}

/** Null when the date falls outside the years we have month lengths for. */
export function adDateKeyToBs(dateKey: string): BsDateParts | null {
  const dayNumber = dayNumberOf(dateKey);
  if (!(dayNumber >= YEAR_STARTS[0]! && dayNumber < YEAR_STARTS.at(-1)!)) return null;

  const index = yearIndexOfDayNumber(dayNumber);
  let remaining = dayNumber - YEAR_STARTS[index]!;
  let month = 0;
  const months = BS_MONTH_LENGTHS[index]!;
  while (remaining >= months[month]!) {
    remaining -= months[month]!;
    month += 1;
  }
  return { year: BS_FIRST_YEAR + index, month: month + 1, day: remaining + 1 };
}

/** Null when there is no such day, or the year is outside the table. */
export function bsToAdDateKey(year: number, month: number, day: number): string | null {
  const months = BS_MONTH_LENGTHS[year - BS_FIRST_YEAR];
  const length = months?.[month - 1];
  if (!months || !length || !(day >= 1 && day <= length)) return null;

  let dayNumber = YEAR_STARTS[year - BS_FIRST_YEAR]! + day - 1;
  for (let i = 0; i < month - 1; i += 1) dayNumber += months[i]!;
  return dateKeyFromDayNumber(dayNumber);
}

export function daysInBsMonth(year: number, month: number): number | null {
  return BS_MONTH_LENGTHS[year - BS_FIRST_YEAR]?.[month - 1] ?? null;
}

export function bsMonthBounds(year: number, month: number): DateKeyBounds | null {
  const length = daysInBsMonth(year, month);
  if (!length) return null;
  const fromKey = bsToAdDateKey(year, month, 1);
  const toKey = bsToAdDateKey(year, month, length);
  return fromKey && toKey ? { fromKey, toKey } : null;
}

export function bsYearBounds(year: number): DateKeyBounds | null {
  const first = bsMonthBounds(year, 1);
  const last = bsMonthBounds(year, 12);
  return first && last ? { fromKey: first.fromKey, toKey: last.toKey } : null;
}

export function bsMonthLabel(month: number): string {
  return BS_MONTH_LABELS[month - 1] ?? "";
}

export function formatBsMonthShort(month: number): string {
  return BS_MONTH_SHORT_LABELS[month - 1] ?? "";
}

export function formatBsDayShort(dateKey: string): string | null {
  const bs = adDateKeyToBs(dateKey);
  return bs && `${bs.day} ${bsMonthLabel(bs.month)}`;
}

export function formatBsDayLong(dateKey: string): string | null {
  const bs = adDateKeyToBs(dateKey);
  return (
    bs && `${formatWeekday(dateKey)}, ${bs.day} ${bsMonthLabel(bs.month)} ${bs.year}`
  );
}

export function formatBsMonthYear(dateKey: string): string | null {
  const bs = adDateKeyToBs(dateKey);
  return bs && `${bsMonthLabel(bs.month)} ${bs.year}`;
}

/** Weekdays are the same in both calendars. */
export function formatWeekday(dateKey: string): string {
  return WEEKDAY_LABELS[weekdayOfDateKey(dateKey)] ?? "";
}

export function formatWeekdayShort(dateKey: string): string {
  return formatWeekday(dateKey).slice(0, 3);
}
