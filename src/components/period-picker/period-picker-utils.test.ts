import { describe, expect, it } from "vitest";

import {
  isLastPage,
  moveCursor,
  pageSubtitle,
  pageTitle,
  pickerCells,
  type PeriodPickerMode,
  type PickerView,
} from "@/components/period-picker/period-picker-utils";
import type { CalendarSystem } from "@/constants/calendar-system";

const TODAY = "2027-01-02"; // Saturday, 18 Poush 2083
const limits = { minKey: "2026-06-10", maxKey: TODAY };

function cells(
  view: PickerView,
  mode: PeriodPickerMode,
  system: CalendarSystem,
  cursorKey = TODAY,
) {
  return pickerCells({
    view,
    mode,
    cursorKey,
    selectedKey: TODAY,
    todayKey: TODAY,
    limits,
    system,
  });
}

describe("period picker", () => {
  it("fills whole weeks from Sunday and shows the English date in each cell", () => {
    const days = cells("days", "day", "BS");
    expect(days.length % 7).toBe(0);
    expect(days[0]).toMatchObject({ key: "2026-12-13", isOutside: true });
    const first = days.find((d) => !d.isOutside);
    expect(first).toMatchObject({ key: "2026-12-16", label: "1", subLabel: "16" });
    expect(days.find((d) => d.key === "2027-01-01")?.subLabel).toBe("1 Jan");
    expect(days.find((d) => d.isCursor)?.ariaLabel).toBe(
      "Saturday, 18 Poush 2083, 2 January 2027",
    );
  });

  it("selects one day, or the whole week it is in", () => {
    const selected = (mode: PeriodPickerMode) =>
      cells("days", mode, "BS")
        .filter((d) => d.isSelected)
        .map((d) => d.key);
    expect(selected("day")).toEqual([TODAY]);
    expect(selected("week")).toHaveLength(7);
    expect(selected("week")[0]).toBe("2026-12-27");
  });

  it("offers only days between the first entry and today", () => {
    const days = cells("days", "day", "BS");
    expect(days.find((d) => d.key === "2027-01-03")?.disabled).toBe(true);
    const months = cells("months", "month", "BS");
    expect(months).toHaveLength(12);
    // Jestha 2083 holds the first entry; Baisakh and Magh are out of range.
    expect(months.map((m) => m.disabled)).toEqual([
      true,
      ...Array<boolean>(8).fill(false),
      ...Array<boolean>(3).fill(true),
    ]);
    expect(months[1]?.key).toBe(limits.minKey);
  });

  it("pages in both calendars", () => {
    expect(pageTitle("days", TODAY, "BS")).toBe("Poush 2083");
    expect(pageSubtitle("days", TODAY, "BS")).toBe("Dec 2026 – Jan 2027");
    expect(pageTitle("days", TODAY, "AD")).toBe("January 2027");
    expect(pageSubtitle("days", TODAY, "AD")).toBeNull();
    expect(cells("years", "year", "BS").map((y) => y.label)).toContain("2083");
    expect(isLastPage("days", TODAY, 1, "BS", limits)).toBe(true);
    expect(isLastPage("days", TODAY, -1, "BS", limits)).toBe(false);
    expect(isLastPage("years", TODAY, -1, "BS", limits)).toBe(true);
  });

  it("moves with the keyboard", () => {
    const move = (view: PickerView, pressed: string) =>
      moveCursor(view, TODAY, pressed, "BS");
    expect(move("days", "ArrowLeft")).toBe("2027-01-01");
    expect(move("days", "ArrowUp")).toBe("2026-12-26");
    expect(move("days", "Home")).toBe("2026-12-27");
    expect(move("days", "PageUp")).toBe("2026-12-04"); // 18 Mangsir
    expect(move("months", "ArrowLeft")).toBe("2026-12-04");
    expect(move("years", "ArrowLeft")).toBe("2026-01-02"); // 18 Poush 2082
    expect(move("days", "a")).toBeNull();
  });
});
