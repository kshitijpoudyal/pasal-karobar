import { describe, expect, it } from "vitest";

import {
  computeStaffStats,
  createEmptyStaffMemberStats,
} from "@/services/staff-stats.service";
import type { StaffAttributionRow } from "@/repository/transaction.repository";

function row(
  overrides: Partial<StaffAttributionRow> & Pick<StaffAttributionRow, "id">,
): StaffAttributionRow {
  return {
    recorded_by_user_id: "user-a",
    type: "INCOME",
    total: 100,
    tip: 10,
    customer_id: "cust-1",
    transaction_date: "2026-08-01T10:00:00.000Z",
    ...overrides,
  };
}

describe("computeStaffStats", () => {
  it("sums income and expense per staff member", () => {
    const result = computeStaffStats(
      [
        row({ id: "tx-1", recorded_by_user_id: "user-a", type: "INCOME", total: 500 }),
        row({ id: "tx-2", recorded_by_user_id: "user-a", type: "EXPENSE", total: 120 }),
        row({ id: "tx-3", recorded_by_user_id: "user-b", type: "INCOME", total: 300 }),
      ],
      ["user-a", "user-b"],
    );

    expect(result.byUserId["user-a"]).toMatchObject({
      moneyIn: 500,
      expense: 120,
      net: 380,
      entries: 2,
    });
    expect(result.byUserId["user-b"]).toMatchObject({
      moneyIn: 300,
      expense: 0,
      net: 300,
      entries: 1,
    });
  });

  it("counts distinct customers and visits including anonymous income rows", () => {
    const result = computeStaffStats(
      [
        row({
          id: "tx-1",
          customer_id: "cust-1",
          transaction_date: "2026-08-01T10:00:00.000Z",
        }),
        row({
          id: "tx-2",
          customer_id: "cust-1",
          transaction_date: "2026-08-02T10:00:00.000Z",
        }),
        row({
          id: "tx-3",
          customer_id: "cust-2",
          transaction_date: "2026-08-03T10:00:00.000Z",
        }),
        row({
          id: "tx-4",
          customer_id: null,
          transaction_date: "2026-08-04T10:00:00.000Z",
        }),
      ],
      ["user-a"],
    );

    expect(result.byUserId["user-a"]).toMatchObject({
      customersHandled: 2,
      visits: 4,
    });
  });

  it("zero-fills members with no attributed rows", () => {
    const result = computeStaffStats([], ["user-a", "user-b"]);

    expect(result.byUserId["user-a"]).toEqual(createEmptyStaffMemberStats("user-a"));
    expect(result.byUserId["user-b"]).toEqual(createEmptyStaffMemberStats("user-b"));
    expect(result.unattributedEntries).toBe(0);
  });

  it("counts unattributed rows separately", () => {
    const result = computeStaffStats(
      [
        row({ id: "tx-1", recorded_by_user_id: null }),
        row({ id: "tx-2", recorded_by_user_id: null, type: "EXPENSE", total: 50 }),
      ],
      ["user-a"],
    );

    expect(result.unattributedEntries).toBe(2);
    expect(result.byUserId["user-a"]?.entries).toBe(0);
  });

  it("tracks the latest transaction date as last active", () => {
    const result = computeStaffStats(
      [
        row({ id: "tx-1", transaction_date: "2026-08-01T10:00:00.000Z" }),
        row({ id: "tx-2", transaction_date: "2026-08-05T10:00:00.000Z" }),
      ],
      ["user-a"],
    );

    expect(result.byUserId["user-a"]?.lastActiveAt).toBe("2026-08-05T10:00:00.000Z");
  });
});
