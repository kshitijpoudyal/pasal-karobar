import { describe, expect, it } from "vitest";

import {
  formatDashboardScrubberLabel,
  resolveDashboardRange,
} from "@/utils/date-ranges";

const TIME_ZONE = "Asia/Kathmandu";
const NOW = new Date("2027-01-02T12:00:00.000Z");

// Runs without any calendar setup: BS ranges must be right on the very first call.
describe("BS dashboard ranges on first use", () => {
  it("covers the whole BS year so far", () => {
    const range = resolveDashboardRange("year", NOW, NOW, TIME_ZONE, "BS");
    expect(range.from).toBe("2026-04-13T18:15:00.000Z");
    expect(range.to).toBe("2027-01-02T18:14:59.999Z");
  });

  it("starts the month on 1 Poush", () => {
    const range = resolveDashboardRange("month", NOW, NOW, TIME_ZONE, "BS");
    expect(range.from).toBe("2026-12-15T18:15:00.000Z");
  });

  it("labels weeks in BS", () => {
    const range = resolveDashboardRange("week", NOW, NOW, TIME_ZONE, "BS");
    expect(formatDashboardScrubberLabel("week", NOW, range, TIME_ZONE, "BS")).toBe(
      "13 Poush – 18 Poush 2083",
    );
  });
});
