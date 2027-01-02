import { describe, expect, it } from "vitest";

import {
  adDateKeyToBs,
  bsMonthBounds,
  bsMonthLabel,
  bsToAdDateKey,
  bsYearBounds,
  daysBetweenDateKeys,
  daysInBsMonth,
  formatBsDayLong,
  formatBsMonthShort,
  formatBsMonthYear,
  formatBsWeekday,
  formatBsWeekdayShort,
} from "@/utils/nepali-calendar";

describe("nepali-calendar", () => {
  it("converts known AD date to BS", () => {
    expect(adDateKeyToBs("2023-04-14")).toEqual({
      year: 2080,
      month: 1,
      day: 1,
    });
  });

  it("converts BS date back to AD dateKey", () => {
    expect(bsToAdDateKey(2080, 1, 1)).toBe("2023-04-14");
  });

  it("returns BS month bounds as AD date keys", () => {
    const bounds = bsMonthBounds(2080, 1);
    expect(bounds).toEqual({
      fromKey: "2023-04-14",
      toKey: "2023-05-14",
    });
  });

  it("returns BS year bounds", () => {
    const bounds = bsYearBounds(2080);
    expect(bounds?.fromKey).toBe("2023-04-14");
    expect(bounds?.toKey).toBe("2024-04-12");
  });

  it("reports variable BS month lengths", () => {
    expect(daysInBsMonth(2080, 1)).toBe(31);
    expect(daysInBsMonth(2080, 2)).toBe(32);
  });

  it("computes day offsets between AD date keys", () => {
    expect(daysBetweenDateKeys("2023-04-14", "2023-04-16")).toBe(2);
  });

  it("formats BS labels", () => {
    expect(bsMonthLabel(4)).toBe("Shrawan");
    expect(formatBsDayLong("2023-04-14")).toContain("2080");
    expect(formatBsMonthYear("2023-04-14")).toContain("2080");
    expect(formatBsWeekdayShort("2023-04-14")).toBe("Fri");
    expect(formatBsWeekday("2026-08-02")).toBe("Sunday");
    expect(formatBsMonthShort(4)).toBe("Shr");
  });

  it("caches repeated AD to BS conversions", () => {
    const first = adDateKeyToBs("2023-04-14");
    const second = adDateKeyToBs("2023-04-14");
    expect(first).toBe(second);
  });

  it("matches published month lengths for 2084 to 2086", () => {
    expect(bsToAdDateKey(2084, 1, 1)).toBe("2027-04-14");
    expect(adDateKeyToBs("2027-06-14")).toEqual({ year: 2084, month: 2, day: 31 });
    expect(adDateKeyToBs("2027-06-15")).toEqual({ year: 2084, month: 3, day: 1 });
    expect(daysInBsMonth(2085, 2)).toBe(32);
    expect(daysInBsMonth(2086, 1)).toBe(30);
  });

  it("round-trips every day from 2080 to 2089", () => {
    for (let year = 2080; year < 2090; year += 1) {
      for (let month = 1; month <= 12; month += 1) {
        for (let day = 1; day <= daysInBsMonth(year, month); day += 1) {
          const key = bsToAdDateKey(year, month, day);
          expect(key && adDateKeyToBs(key)).toEqual({ year, month, day });
        }
      }
    }
  });
});
