import { getHours, parseISO } from "date-fns";

import type { CalendarSystem } from "@/constants/calendar-system";
import type { ActivityTimeframe } from "@/utils/date-ranges";
import type { DashboardGranularity } from "@/utils/date-ranges";
import type { Transaction } from "@/types/database";
import {
  calendarParts,
  formatAdDateKey,
  formatMonthYear,
  periodBounds,
} from "@/utils/calendar";
import { addDaysToDateKey, parseDateKey } from "@/utils/date-key";
import {
  formatBsDayLong,
  formatBsDayShort,
  formatWeekday,
} from "@/utils/nepali-calendar";

export { parseDateKey };

export const DEFAULT_BUSINESS_TIMEZONE = "Asia/Kathmandu";

export function resolveBusinessTimeZone(timeZone?: string | null): string {
  const trimmed = timeZone?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : DEFAULT_BUSINESS_TIMEZONE;
}

function instantFromIso(iso: string): Date {
  return parseISO(iso);
}

function calendarPartsInTimeZone(
  iso: string,
  timeZone: string,
): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instantFromIso(iso));
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  return { year, month, day };
}

export function dateKeyInTimeZone(iso: string, timeZone: string): string {
  const { year, month, day } = calendarPartsInTimeZone(iso, timeZone);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function hourInTimeZone(iso: string, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instantFromIso(iso));
  const hourPart = parts.find((p) => p.type === "hour");
  return hourPart ? Number.parseInt(hourPart.value, 10) : 0;
}

export function formatTimeInBusinessZone(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(instantFromIso(iso));
}

export function businessTimeZoneShortLabel(timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "shortGeneric",
    }).formatToParts(new Date());
    const name = parts.find((p) => p.type === "timeZoneName")?.value;
    return name ?? timeZone;
  } catch {
    return timeZone;
  }
}

export function startOfZonedDay(dateKey: string, timeZone: string): Date {
  const { year, month, day } = parseDateKey(dateKey);
  let low = Date.UTC(year, month - 1, day - 1, 0, 0, 0);
  let high = Date.UTC(year, month - 1, day + 1, 23, 59, 59);
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    const midKey = dateKeyInTimeZone(new Date(mid).toISOString(), timeZone);
    if (midKey < dateKey) low = mid + 1;
    else high = mid;
  }
  return new Date(low);
}

export function endOfZonedDay(dateKey: string, timeZone: string): Date {
  const nextKey = addDaysToDateKey(dateKey, 1);
  return new Date(startOfZonedDay(nextKey, timeZone).getTime() - 1);
}

export function businessTodayDateKey(timeZone: string, now: Date = new Date()): string {
  return dateKeyInTimeZone(now.toISOString(), timeZone);
}

export function formatDayLabelForDateKey(
  dateKey: string,
  timeZone: string,
  now: Date = new Date(),
  calendarSystem: CalendarSystem = "AD",
): string {
  const todayKey = businessTodayDateKey(timeZone, now);
  const yesterdayKey = addDaysToDateKey(todayKey, -1);

  if (calendarSystem === "BS") {
    const bsShort = formatBsDayShort(dateKey);
    if (!bsShort) {
      return formatAdDateKey(dateKey, "EEEE, do MMM");
    }
    if (dateKey === todayKey) {
      return `Today, ${bsShort}`;
    }
    if (dateKey === yesterdayKey) {
      return `Yesterday, ${bsShort}`;
    }
    return `${formatWeekday(dateKey)}, ${bsShort}`;
  }

  if (dateKey === todayKey) {
    return `Today, ${formatAdDateKey(dateKey, "do MMM")}`;
  }
  if (dateKey === yesterdayKey) {
    return `Yesterday, ${formatAdDateKey(dateKey, "do MMM")}`;
  }
  return formatAdDateKey(dateKey, "EEEE, do MMM");
}

export function zonedPeriodBounds(
  granularity: DashboardGranularity,
  anchorDate: Date,
  timeZone: string,
  now: Date = new Date(),
  calendarSystem: CalendarSystem = "AD",
): { from: string; to: string } {
  const anchorKey = dateKeyInTimeZone(anchorDate.toISOString(), timeZone);
  const todayKey = businessTodayDateKey(timeZone, now);
  const todayEnd = endOfZonedDay(todayKey, timeZone);

  const bounds = periodBounds(granularity, anchorKey, calendarSystem);

  let from = startOfZonedDay(bounds.fromKey, timeZone);
  let to = endOfZonedDay(bounds.toKey, timeZone);

  if (to.getTime() > todayEnd.getTime()) {
    to = todayEnd;
  }
  if (from.getTime() > todayEnd.getTime()) {
    from = startOfZonedDay(todayKey, timeZone);
  }

  return { from: from.toISOString(), to: to.toISOString() };
}

const ACTIVITY_PERIODS: Record<ActivityTimeframe, DashboardGranularity> = {
  Today: "day",
  "This Week": "week",
  "This Month": "month",
  "This Year": "year",
};

export function getActivityDateRangeInTimeZone(
  timeframe: ActivityTimeframe,
  timeZone: string,
  now: Date = new Date(),
  calendarSystem: CalendarSystem = "AD",
): { from: string; to: string } {
  const todayKey = businessTodayDateKey(timeZone, now);
  const bounds = periodBounds(ACTIVITY_PERIODS[timeframe], todayKey, calendarSystem);
  const toKey = timeframe === "This Week" ? bounds.toKey : todayKey;

  return {
    from: startOfZonedDay(bounds.fromKey, timeZone).toISOString(),
    to: endOfZonedDay(toKey, timeZone).toISOString(),
  };
}

export function formatPeriodLabel(
  granularity: DashboardGranularity,
  range: { from: string; to: string },
  timeZone: string,
  calendarSystem: CalendarSystem,
): string {
  const fromKey = dateKeyInTimeZone(range.from, timeZone);
  const toKey = dateKeyInTimeZone(range.to, timeZone);
  const isBs = calendarSystem === "BS";

  switch (granularity) {
    case "day":
      return (
        (isBs && formatBsDayLong(fromKey)) ||
        formatAdDateKey(fromKey, "EEE, d MMM yyyy")
      );
    case "week": {
      const from = isBs ? formatBsDayShort(fromKey) : null;
      const to = isBs ? formatBsDayShort(toKey) : null;
      if (from && to) {
        return `${from} – ${to} ${calendarParts(toKey, calendarSystem).year}`;
      }
      return `${formatAdDateKey(fromKey, "d MMM")} – ${formatAdDateKey(toKey, "d MMM yyyy")}`;
    }
    case "month":
      return formatMonthYear(fromKey, calendarSystem);
    case "year":
      return String(calendarParts(fromKey, calendarSystem).year);
  }
}

export function groupTransactionsByDayInTimeZone(
  transactions: Transaction[],
  timeZone: string,
): [string, Transaction[]][] {
  const groups = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    const key = dateKeyInTimeZone(tx.transaction_date, timeZone);
    const list = groups.get(key) ?? [];
    list.push(tx);
    groups.set(key, list);
  }
  return [...groups.entries()].sort(([a], [b]) => b.localeCompare(a));
}

const mismatchLoggedContexts = new Set<string>();

export function logTimezoneFormatMismatch(
  iso: string,
  businessTimeZone: string,
  context: string,
): void {
  if (process.env.NODE_ENV !== "development") return;
  if (process.env.NEXT_PUBLIC_DEBUG_TZ === "0") return;
  const key = `${context}:${iso.slice(0, 19)}`;
  if (mismatchLoggedContexts.has(key)) return;

  const businessHour = hourInTimeZone(iso, businessTimeZone);
  const localHour = getHours(parseISO(iso));
  if (businessHour === localHour) return;

  mismatchLoggedContexts.add(key);
  console.debug("[business-datetime] local vs business hour mismatch", {
    context,
    iso,
    businessTimeZone,
    businessHour,
    localHour,
  });
}
