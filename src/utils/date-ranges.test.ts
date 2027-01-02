import { describe, expect, it } from "vitest";

import {
  formatDashboardScrubberLabel,
  resolveDashboardRange,
  stepDashboardAnchor,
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
    expect(formatDashboardScrubberLabel("week", range, TIME_ZONE, "BS")).toBe(
      "12 Poush – 18 Poush 2083",
    );
  });

  it("starts the week on Sunday in BS and on Monday in AD", () => {
    const from = (system: "AD" | "BS") =>
      resolveDashboardRange("week", NOW, NOW, TIME_ZONE, system).from;
    expect(from("BS")).toBe("2026-12-26T18:15:00.000Z"); // Sunday 27 December
    expect(from("AD")).toBe("2026-12-27T18:15:00.000Z"); // Monday 28 December
  });

  it("steps month by month without skipping or repeating one", () => {
    for (const system of ["AD", "BS"] as const) {
      let anchor = NOW;
      const labels = new Set<string>();
      for (let i = 0; i < 36; i += 1) {
        const range = resolveDashboardRange("month", anchor, NOW, TIME_ZONE, system);
        labels.add(formatDashboardScrubberLabel("month", range, TIME_ZONE, system));
        anchor = stepDashboardAnchor("month", anchor, -1, TIME_ZONE, system);
      }
      expect(labels.size).toBe(36);
    }
  });
});
