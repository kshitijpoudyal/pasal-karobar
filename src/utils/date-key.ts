/**
 * Date keys are plain calendar dates written "YYYY-MM-DD" in A.D. They carry no
 * time and no time zone, so moving between days is whole-number arithmetic.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type DateParts = {
  year: number;
  /** 1 to 12. */
  month: number;
  day: number;
};

export function toDateKey({ year, month, day }: DateParts): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseDateKey(dateKey: string): DateParts {
  const [yearStr, monthStr, dayStr] = dateKey.split("-");
  return {
    year: Number.parseInt(yearStr ?? "0", 10),
    month: Number.parseInt(monthStr ?? "0", 10),
    day: Number.parseInt(dayStr ?? "0", 10),
  };
}

/** Days since 1 January 1970. NaN when the key is not a date. */
export function dayNumberOf(dateKey: string): number {
  const { year, month, day } = parseDateKey(dateKey);
  return Date.UTC(year, month - 1, day) / MS_PER_DAY;
}

export function dateKeyFromDayNumber(dayNumber: number): string {
  return new Date(dayNumber * MS_PER_DAY).toISOString().slice(0, 10);
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  return dateKeyFromDayNumber(dayNumberOf(dateKey) + days);
}

export function daysBetweenDateKeys(fromKey: string, toKey: string): number {
  return dayNumberOf(toKey) - dayNumberOf(fromKey);
}

/** 0 = Sunday, 6 = Saturday. */
export function weekdayOfDateKey(dateKey: string): number {
  // 1 January 1970 was a Thursday.
  return (((dayNumberOf(dateKey) + 4) % 7) + 7) % 7;
}

export function eachDateKey(fromKey: string, toKey: string): string[] {
  const from = dayNumberOf(fromKey);
  const count = dayNumberOf(toKey) - from + 1;
  return Array.from({ length: Math.max(0, count) }, (_, i) =>
    dateKeyFromDayNumber(from + i),
  );
}

export function daysInAdMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
