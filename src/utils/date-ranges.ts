import { isAfter, isBefore, parseISO } from "date-fns";

import type { CalendarSystem } from "@/constants/calendar-system";
import {
  DEFAULT_BUSINESS_TIMEZONE,
  businessTodayDateKey,
  dateKeyInTimeZone,
  endOfZonedDay,
  formatPeriodLabel,
  getActivityDateRangeInTimeZone,
  startOfZonedDay,
  zonedPeriodBounds,
} from "@/utils/business-datetime";
import { periodBounds, shiftPeriod } from "@/utils/calendar";

export type ActivityTimeframe = "Today" | "This Week" | "This Month" | "This Year";

export type ActivityCategoryFilter = "All" | "Income" | "Expense";

export type DashboardGranularity = "day" | "week" | "month" | "year";

export function getActivityDateRange(
  timeframe: ActivityTimeframe,
  timeZone: string = DEFAULT_BUSINESS_TIMEZONE,
  now: Date = new Date(),
  calendarSystem: CalendarSystem = "AD",
): {
  from: string;
  to: string;
} {
  return getActivityDateRangeInTimeZone(timeframe, timeZone, now, calendarSystem);
}

export function resolveDashboardRange(
  granularity: DashboardGranularity,
  anchorDate: Date,
  now: Date = new Date(),
  timeZone: string = DEFAULT_BUSINESS_TIMEZONE,
  calendarSystem: CalendarSystem = "AD",
): { from: string; to: string } {
  return zonedPeriodBounds(granularity, anchorDate, timeZone, now, calendarSystem);
}

export function stepDashboardAnchor(
  granularity: DashboardGranularity,
  anchorDate: Date,
  direction: -1 | 1,
  timeZone: string = DEFAULT_BUSINESS_TIMEZONE,
  calendarSystem: CalendarSystem = "AD",
): Date {
  // Step from the period's first day: stepping back from the 31st and forward
  // again would otherwise settle on the 30th.
  const anchorKey = dateKeyInTimeZone(anchorDate.toISOString(), timeZone);
  const fromKey =
    granularity === "month" || granularity === "year"
      ? periodBounds(granularity, anchorKey, calendarSystem).fromKey
      : anchorKey;
  return startOfZonedDay(
    shiftPeriod(fromKey, granularity, direction, calendarSystem),
    timeZone,
  );
}

export function resolvePriorDashboardRange(
  granularity: DashboardGranularity,
  anchorDate: Date,
  now: Date = new Date(),
  timeZone: string = DEFAULT_BUSINESS_TIMEZONE,
  calendarSystem: CalendarSystem = "AD",
): { from: string; to: string } {
  const priorAnchor = stepDashboardAnchor(
    granularity,
    anchorDate,
    -1,
    timeZone,
    calendarSystem,
  );
  return resolveDashboardRange(granularity, priorAnchor, now, timeZone, calendarSystem);
}

export function isDashboardAtLatest(
  granularity: DashboardGranularity,
  anchorDate: Date,
  now: Date = new Date(),
  timeZone: string = DEFAULT_BUSINESS_TIMEZONE,
  calendarSystem: CalendarSystem = "AD",
): boolean {
  const { to } = resolveDashboardRange(
    granularity,
    anchorDate,
    now,
    timeZone,
    calendarSystem,
  );
  const todayKey = businessTodayDateKey(timeZone, now);
  const todayEnd = endOfZonedDay(todayKey, timeZone);
  return parseISO(to).getTime() >= todayEnd.getTime();
}

export function clampAnchorToToday(
  anchorDate: Date,
  now: Date = new Date(),
  timeZone: string = DEFAULT_BUSINESS_TIMEZONE,
): Date {
  const todayKey = businessTodayDateKey(timeZone, now);
  const todayEnd = endOfZonedDay(todayKey, timeZone);
  if (isAfter(anchorDate, todayEnd)) {
    return startOfZonedDay(todayKey, timeZone);
  }
  return anchorDate;
}

export function formatDashboardScrubberLabel(
  granularity: DashboardGranularity,
  range: { from: string; to: string },
  timeZone: string = DEFAULT_BUSINESS_TIMEZONE,
  calendarSystem: CalendarSystem = "AD",
): string {
  return formatPeriodLabel(granularity, range, timeZone, calendarSystem);
}

export function formatDashboardComparisonLabel(
  granularity: DashboardGranularity,
): string {
  switch (granularity) {
    case "day":
      return "vs yesterday";
    case "week":
      return "vs last week";
    case "month":
      return "vs last month";
    case "year":
      return "vs last year";
  }
}

export function clampAnchorToDataBounds(
  anchorDate: Date,
  earliestData: Date | null,
  now: Date = new Date(),
  timeZone: string = DEFAULT_BUSINESS_TIMEZONE,
): Date {
  let date = clampAnchorToToday(anchorDate, now, timeZone);
  if (earliestData) {
    const minDay = startOfZonedDay(
      businessTodayDateKey(timeZone, earliestData),
      timeZone,
    );
    if (isBefore(date, minDay)) date = minDay;
  }
  return date;
}
