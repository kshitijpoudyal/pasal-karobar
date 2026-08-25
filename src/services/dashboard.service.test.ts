import { beforeAll, describe, expect, it } from "vitest";

import { buildPerformanceTrajectory } from "@/services/dashboard.service";
import type { Transaction } from "@/types/database";
import { loadNepaliModule } from "@/utils/nepali-calendar";

const TIME_ZONE = "Asia/Kathmandu";

function incomeTx(id: string, iso: string, total = 100): Transaction {
  return {
    id,
    business_id: "biz-1",
    type: "INCOME",
    service_id: "svc-1",
    expense_category_id: null,
    customer_id: "cust-1",
    recorded_by_user_id: null,
    subtotal: total,
    tip: 0,
    total,
    payment_method: "CASH",
    note: null,
    transaction_date: iso,
    created_at: iso,
    updated_at: iso,
  };
}

describe("buildPerformanceTrajectory", () => {
  beforeAll(async () => {
    await loadNepaliModule();
  });

  it("labels week view with BS weekday shorts when calendar is BS", () => {
    const fromIso = "2023-04-14T00:00:00.000+05:45";
    const toIso = "2023-04-20T23:59:59.999+05:45";
    const points = buildPerformanceTrajectory(
      "week",
      fromIso,
      toIso,
      [incomeTx("tx-1", "2023-04-14T10:00:00.000+05:45")],
      TIME_ZONE,
      "BS",
    );

    expect(points[0]?.label).toBe("Fri");
    expect(points.some((point) => point.income > 0)).toBe(true);
  });

  it("labels month view with BS day numbers when calendar is BS", () => {
    const fromIso = "2023-04-14T00:00:00.000+05:45";
    const toIso = "2023-05-10T23:59:59.999+05:45";
    const points = buildPerformanceTrajectory(
      "month",
      fromIso,
      toIso,
      [incomeTx("tx-1", "2023-04-14T10:00:00.000+05:45")],
      TIME_ZONE,
      "BS",
    );

    expect(points[0]?.label).toBe("1");
    expect(points.at(-1)?.label).toBe("27");
    expect(points.some((point) => point.income > 0)).toBe(true);
  });

  it("labels month view with AD day numbers when calendar is AD", () => {
    const fromIso = "2026-08-01T00:00:00.000+05:45";
    const toIso = "2026-08-25T23:59:59.999+05:45";
    const points = buildPerformanceTrajectory(
      "month",
      fromIso,
      toIso,
      [incomeTx("tx-1", "2026-08-01T10:00:00.000+05:45")],
      TIME_ZONE,
      "AD",
    );

    expect(points[0]?.label).toBe("1");
    expect(points.at(-1)?.label).toBe("25");
  });

  it("buckets year view by BS months when calendar is BS", () => {
    const fromIso = "2023-04-14T00:00:00.000+05:45";
    const toIso = "2024-04-12T23:59:59.999+05:45";
    const points = buildPerformanceTrajectory(
      "year",
      fromIso,
      toIso,
      [incomeTx("tx-1", "2023-04-14T10:00:00.000+05:45")],
      TIME_ZONE,
      "BS",
    );

    expect(points).toHaveLength(12);
    expect(points[0]?.label).toBe("Bai");
    expect(points[0]?.income).toBeGreaterThan(0);
  });
});
