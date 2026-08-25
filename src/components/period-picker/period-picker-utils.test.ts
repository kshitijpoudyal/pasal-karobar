import { beforeAll, describe, expect, it } from "vitest";

import {
  resolveBsViewParts,
  todayBsViewParts,
} from "@/components/period-picker/period-picker-utils";
import { loadNepaliModule } from "@/utils/nepali-calendar";

const TIME_ZONE = "Asia/Kathmandu";

describe("period-picker-utils", () => {
  beforeAll(async () => {
    await loadNepaliModule();
  });

  it("resolves BS view parts for the anchor date", () => {
    const anchor = new Date("2023-05-15T12:00:00.000+05:45");
    expect(resolveBsViewParts(anchor, TIME_ZONE)).toEqual({
      year: 2080,
      month: 2,
    });
  });

  it("opens the picker on today's BS month in Kathmandu", () => {
    const todayView = todayBsViewParts(TIME_ZONE, new Date("2026-08-25T12:00:00.000+05:45"));
    expect(todayView).toEqual({
      year: 2083,
      month: 5,
    });
  });
});
