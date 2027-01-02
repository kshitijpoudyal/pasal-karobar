import type { CalendarSystem } from "@/constants/calendar-system";
import {
  calendarParts,
  formatAdDateKey,
  formatAdSpan,
  formatMonthName,
  formatMonthYear,
  monthGrid,
  monthStartsInYear,
  periodBounds,
  shiftPeriod,
  type CalendarPeriod,
} from "@/utils/calendar";
import { formatDateKeyForDisplay } from "@/utils/format-date-key";

export type PeriodPickerMode = CalendarPeriod;

/** What the page shows. A mode opens on its own view and can zoom out from it. */
export type PickerView = "days" | "months" | "years";

export const VIEW_FOR_MODE: Record<PeriodPickerMode, PickerView> = {
  day: "days",
  week: "days",
  month: "months",
  year: "years",
};

export const ZOOM_OUT: Record<PickerView, PickerView | null> = {
  days: "months",
  months: "years",
  years: null,
};

export const ZOOM_IN: Record<PickerView, PickerView> = {
  years: "months",
  months: "days",
  days: "days",
};

const YEARS_PER_PAGE = 12;

/** The days a person may pick, both ends included. */
export type PickerLimits = { minKey: string; maxKey: string };

export type PickerCell = {
  /** The A.D. day that picking this cell lands on, already inside the limits. */
  key: string;
  label: string;
  /** The same date in the other calendar. */
  subLabel?: string;
  ariaLabel: string;
  disabled: boolean;
  isCursor: boolean;
  isSelected: boolean;
  isCurrent: boolean;
  /** A neighbouring month's day, shown to complete the week. */
  isOutside: boolean;
};

export function clampKey(key: string, { minKey, maxKey }: PickerLimits): string {
  if (key > maxKey) return maxKey;
  return key < minKey ? minKey : key;
}

function firstYearOnPage(year: number): number {
  return year - (year % YEARS_PER_PAGE);
}

/** Moves one page: a month of days, a year of months, or 12 years. */
export function shiftPage(
  view: PickerView,
  key: string,
  direction: -1 | 1,
  system: CalendarSystem,
): string {
  if (view === "days") return shiftPeriod(key, "month", direction, system);
  return shiftPeriod(
    key,
    "year",
    direction * (view === "months" ? 1 : YEARS_PER_PAGE),
    system,
  );
}

/** True when the page before or after this one has nothing to pick. */
export function isLastPage(
  view: PickerView,
  key: string,
  direction: -1 | 1,
  system: CalendarSystem,
  limits: PickerLimits,
): boolean {
  const { fromKey, toKey } = pageBounds(view, key, system);
  return direction === 1 ? toKey >= limits.maxKey : fromKey <= limits.minKey;
}

function pageBounds(view: PickerView, key: string, system: CalendarSystem) {
  if (view === "days") return periodBounds("month", key, system);
  if (view === "months") return periodBounds("year", key, system);
  const { year } = calendarParts(key, system);
  const offset = firstYearOnPage(year) - year;
  return {
    fromKey: periodBounds("year", shiftPeriod(key, "year", offset, system), system)
      .fromKey,
    toKey: periodBounds(
      "year",
      shiftPeriod(key, "year", offset + YEARS_PER_PAGE - 1, system),
      system,
    ).toKey,
  };
}

/** Where a key press moves the cursor, or null when the key means nothing here. */
export function moveCursor(
  view: PickerView,
  key: string,
  pressed: string,
  system: CalendarSystem,
): string | null {
  if (pressed === "PageUp") return shiftPage(view, key, -1, system);
  if (pressed === "PageDown") return shiftPage(view, key, 1, system);

  const unit = view === "days" ? "day" : view === "months" ? "month" : "year";
  const perRow = view === "days" ? 7 : 3;
  const steps: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -perRow,
    ArrowDown: perRow,
  };
  const step = steps[pressed];
  if (step) return shiftPeriod(key, unit, step, system);

  if (view === "days" && (pressed === "Home" || pressed === "End")) {
    const week = periodBounds("week", key, system);
    return pressed === "Home" ? week.fromKey : week.toKey;
  }
  return null;
}

export function pageTitle(
  view: PickerView,
  key: string,
  system: CalendarSystem,
): string {
  if (view === "days") return formatMonthYear(key, system);
  const { year } = calendarParts(key, system);
  if (view === "months") return String(year);
  const first = firstYearOnPage(year);
  return `${first} – ${first + YEARS_PER_PAGE - 1}`;
}

/** The English months or years this Nepali page covers. */
export function pageSubtitle(
  view: PickerView,
  key: string,
  system: CalendarSystem,
): string | null {
  if (system !== "BS") return null;
  if (view === "days") return formatAdSpan(periodBounds("month", key, system));
  const { fromKey, toKey } = pageBounds(view, key, system);
  return `${fromKey.slice(0, 4)} – ${toKey.slice(0, 4)} A.D.`;
}

export function pickerCells({
  view,
  mode,
  cursorKey,
  selectedKey,
  todayKey,
  limits,
  system,
}: {
  view: PickerView;
  mode: PeriodPickerMode;
  cursorKey: string;
  selectedKey: string;
  todayKey: string;
  limits: PickerLimits;
  system: CalendarSystem;
}): PickerCell[] {
  const isBs = system === "BS";

  if (view === "days") {
    const month = periodBounds("month", cursorKey, system);
    const selected = periodBounds(
      mode === "week" ? "week" : "day",
      selectedKey,
      system,
    );
    return monthGrid(cursorKey, system).map((key) => ({
      key,
      label: String(calendarParts(key, system).day),
      subLabel: isBs
        ? formatAdDateKey(key, key.endsWith("-01") ? "d MMM" : "d")
        : undefined,
      ariaLabel: isBs
        ? `${formatDateKeyForDisplay(key, system)}, ${formatAdDateKey(key, "d MMMM yyyy")}`
        : formatDateKeyForDisplay(key, system),
      disabled: key < limits.minKey || key > limits.maxKey,
      isCursor: key === cursorKey,
      isSelected: key >= selected.fromKey && key <= selected.toKey,
      isCurrent: key === todayKey,
      isOutside: key < month.fromKey || key > month.toKey,
    }));
  }

  const period = view === "months" ? "month" : "year";
  const starts =
    view === "months"
      ? monthStartsInYear(cursorKey, system)
      : Array.from({ length: YEARS_PER_PAGE }, (_, i) => {
          const { year } = calendarParts(cursorKey, system);
          const offset = firstYearOnPage(year) + i - year;
          const key = shiftPeriod(cursorKey, "year", offset, system);
          return periodBounds("year", key, system).fromKey;
        });

  return starts.map((start) => {
    const { fromKey, toKey } = periodBounds(period, start, system);
    const contains = (key: string) => key >= fromKey && key <= toKey;
    const { year } = calendarParts(start, system);
    const label =
      view === "months"
        ? formatMonthName(start, system, isBs ? "long" : "short")
        : String(year);
    const span =
      view === "months"
        ? `${formatAdDateKey(fromKey, "MMM")} – ${formatAdDateKey(toKey, "MMM")}`
        : `${fromKey.slice(0, 4)} – ${toKey.slice(2, 4)}`;
    return {
      key: clampKey(start, limits),
      label,
      subLabel: isBs ? span : undefined,
      ariaLabel: `${view === "months" ? formatMonthYear(start, system) : label}${isBs ? `, ${span}` : ""}`,
      disabled: toKey < limits.minKey || fromKey > limits.maxKey,
      isCursor: contains(cursorKey),
      isSelected: contains(selectedKey),
      isCurrent: contains(todayKey),
      isOutside: false,
    };
  });
}
