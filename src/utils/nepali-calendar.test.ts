import { describe, expect, it } from "vitest";

import {
  BS_FIRST_YEAR,
  BS_LAST_CONFIRMED_YEAR,
  BS_MONTH_LENGTHS,
} from "@/constants/bs-month-lengths";
import { monthGrid, periodBounds, shiftPeriod } from "@/utils/calendar";
import { addDaysToDateKey, weekdayOfDateKey } from "@/utils/date-key";
import {
  adDateKeyToBs,
  BS_MAX_DATE_KEY,
  BS_MIN_DATE_KEY,
  bsMonthBounds,
  bsToAdDateKey,
  bsYearBounds,
  daysInBsMonth,
  formatBsDayLong,
  formatBsMonthShort,
  formatBsMonthYear,
  formatWeekday,
  formatWeekdayShort,
} from "@/utils/nepali-calendar";

describe("nepali-calendar", () => {
  it("knows the Nepali New Year of each recent year", () => {
    const newYears: Record<number, string> = {
      2070: "2013-04-14",
      2073: "2016-04-13",
      2077: "2020-04-13",
      2080: "2023-04-14",
      2081: "2024-04-13",
      2082: "2025-04-14",
      2083: "2026-04-14",
      2084: "2027-04-14",
    };
    for (const [year, key] of Object.entries(newYears)) {
      expect(bsToAdDateKey(Number(year), 1, 1)).toBe(key);
      expect(adDateKeyToBs(key)).toEqual({ year: Number(year), month: 1, day: 1 });
    }
  });

  it("converts every day from 2070 to 2090 both ways, with none missing", () => {
    let key = bsToAdDateKey(2070, 1, 1)!;
    for (let year = 2070; year <= 2090; year += 1) {
      for (let month = 1; month <= 12; month += 1) {
        for (let day = 1; day <= daysInBsMonth(year, month)!; day += 1) {
          expect(bsToAdDateKey(year, month, day)).toBe(key);
          expect(adDateKeyToBs(key)).toEqual({ year, month, day });
          key = addDaysToDateKey(key, 1);
        }
      }
    }
  });

  it("has a full table: 12 months of 29 to 32 days, 365 or 366 in a year", () => {
    BS_MONTH_LENGTHS.forEach((months) => {
      expect(months).toHaveLength(12);
      expect(months.every((days) => days >= 29 && days <= 32)).toBe(true);
      expect([365, 366]).toContain(months.reduce((sum, days) => sum + days, 0));
    });
    expect(BS_FIRST_YEAR + BS_MONTH_LENGTHS.length - 1).toBe(2090);
    expect(BS_LAST_CONFIRMED_YEAR).toBeLessThanOrEqual(2090);
  });

  it("returns null outside the table and for days that do not exist", () => {
    expect(adDateKeyToBs(addDaysToDateKey(BS_MIN_DATE_KEY, -1))).toBeNull();
    expect(adDateKeyToBs(addDaysToDateKey(BS_MAX_DATE_KEY, 1))).toBeNull();
    expect(adDateKeyToBs(BS_MAX_DATE_KEY)).toEqual({ year: 2090, month: 12, day: 30 });
    expect(adDateKeyToBs("not a date")).toBeNull();
    expect(bsToAdDateKey(2083, 1, 32)).toBeNull();
    expect(bsToAdDateKey(2083, 13, 1)).toBeNull();
    expect(bsToAdDateKey(2091, 1, 1)).toBeNull();
  });

  it("returns month and year bounds", () => {
    expect(bsMonthBounds(2080, 1)).toEqual({
      fromKey: "2023-04-14",
      toKey: "2023-05-14",
    });
    expect(bsYearBounds(2080)).toEqual({ fromKey: "2023-04-14", toKey: "2024-04-12" });
    expect(periodBounds("month", "2026-08-25", "AD")).toEqual({
      fromKey: "2026-08-01",
      toKey: "2026-08-31",
    });
  });

  it("formats labels", () => {
    expect(formatBsDayLong("2023-04-14")).toBe("Friday, 1 Baisakh 2080");
    expect(formatBsMonthYear("2026-07-01")).toBe("Ashadh 2083");
    expect(formatWeekday("2026-08-02")).toBe("Sunday");
    expect(formatWeekdayShort("2023-04-14")).toBe("Fri");
    const shorts = Array.from({ length: 12 }, (_, i) => formatBsMonthShort(i + 1));
    expect(new Set(shorts).size).toBe(12);
  });

  it("keeps the day of the month when shifting, or uses the last day", () => {
    const lastOfAshadh = bsToAdDateKey(2083, 3, 32)!;
    expect(shiftPeriod(lastOfAshadh, "month", 1, "BS")).toBe(
      bsToAdDateKey(2083, 4, 31),
    );
    expect(shiftPeriod("2024-02-29", "year", 1, "AD")).toBe("2025-02-28");
    expect(shiftPeriod("2026-01-31", "month", -2, "AD")).toBe("2025-11-30");
  });

  it("lays out months from Sunday in BS and Monday in AD", () => {
    expect(weekdayOfDateKey(monthGrid("2027-01-02", "BS")[0]!)).toBe(0);
    expect(weekdayOfDateKey(monthGrid("2027-01-02", "AD")[0]!)).toBe(1);
  });
});
