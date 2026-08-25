import { beforeAll, describe, expect, it } from "vitest";

import {
  dateKeyInTimeZone,
  formatTimeInBusinessZone,
  groupTransactionsByDayInTimeZone,
  hourInTimeZone,
  resolveCalendarMonthBounds,
  zonedPeriodBounds,
} from "@/utils/business-datetime";
import type { Transaction } from "@/types/database";
import { loadNepaliModule } from "@/utils/nepali-calendar";

const SAMPLE_ISO = "2026-08-07T11:44:07.205Z";
const KATHMANDU = "Asia/Kathmandu";
const CHICAGO = "America/Chicago";

describe("business-datetime", () => {
  beforeAll(async () => {
    await loadNepaliModule();
  });

  it("maps UTC instant to business date key and hour in Kathmandu", () => {
    expect(dateKeyInTimeZone(SAMPLE_ISO, KATHMANDU)).toBe("2026-08-07");
    expect(hourInTimeZone(SAMPLE_ISO, KATHMANDU)).toBe(17);
    expect(formatTimeInBusinessZone(SAMPLE_ISO, KATHMANDU)).toMatch(/5:29/);
  });

  it("uses a different local hour in another timezone", () => {
    expect(hourInTimeZone(SAMPLE_ISO, CHICAGO)).not.toBe(
      hourInTimeZone(SAMPLE_ISO, KATHMANDU),
    );
  });

  it("groups transactions by business calendar day", () => {
    const txs = [
      { transaction_date: "2026-08-07T11:44:07.205Z" },
      { transaction_date: "2026-08-07T12:38:51.834Z" },
    ] as Transaction[];
    const grouped = groupTransactionsByDayInTimeZone(txs, KATHMANDU);
    expect(grouped).toHaveLength(1);
    expect(grouped[0]?.[0]).toBe("2026-08-07");
  });

  it("resolves AD month bounds from the first through last day", () => {
    expect(resolveCalendarMonthBounds("2026-08-25", "AD")).toEqual({
      fromKey: "2026-08-01",
      toKey: "2026-08-31",
    });
  });

  it("resolves BS month bounds from the first through last BS day", () => {
    expect(resolveCalendarMonthBounds("2023-05-14", "BS")).toEqual({
      fromKey: "2023-04-14",
      toKey: "2023-05-14",
    });
  });

  it("builds month dashboard range from the calendar month start", () => {
    const anchor = new Date("2023-05-10T12:00:00.000+05:45");
    const range = zonedPeriodBounds("month", anchor, KATHMANDU, anchor, "BS");
    expect(dateKeyInTimeZone(range.from, KATHMANDU)).toBe("2023-04-14");
  });
});
