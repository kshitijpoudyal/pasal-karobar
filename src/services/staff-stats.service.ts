import type { TransactionRepository } from "@/repository/transaction.repository";
import type { StaffAttributionRow } from "@/repository/transaction.repository";
import type { OwnerGuard } from "@/services/owner-guard";
import {
  countDistinctVisits,
  toIncomeVisitRows,
} from "@/utils/customer-visits";

export type StaffMemberStats = {
  userId: string;
  moneyIn: number;
  expense: number;
  net: number;
  customersHandled: number;
  visits: number;
  tips: number;
  entries: number;
  lastActiveAt: string | null;
};

export type StaffStatsResult = {
  byUserId: Record<string, StaffMemberStats>;
  unattributedEntries: number;
};

export function createEmptyStaffMemberStats(userId: string): StaffMemberStats {
  return {
    userId,
    moneyIn: 0,
    expense: 0,
    net: 0,
    customersHandled: 0,
    visits: 0,
    tips: 0,
    entries: 0,
    lastActiveAt: null,
  };
}

export function computeStaffStats(
  rows: StaffAttributionRow[],
  memberUserIds: string[],
): StaffStatsResult {
  const byUserId: Record<string, StaffMemberStats> = {};
  for (const userId of memberUserIds) {
    byUserId[userId] = createEmptyStaffMemberStats(userId);
  }

  let unattributedEntries = 0;
  const rowsByUser = new Map<string, StaffAttributionRow[]>();

  for (const row of rows) {
    if (!row.recorded_by_user_id) {
      unattributedEntries += 1;
      continue;
    }

    const userId = row.recorded_by_user_id;
    if (!byUserId[userId]) continue;

    const list = rowsByUser.get(userId) ?? [];
    list.push(row);
    rowsByUser.set(userId, list);
  }

  for (const [userId, userRows] of rowsByUser) {
    const stats = byUserId[userId]!;

    for (const row of userRows) {
      stats.entries += 1;
      if (!stats.lastActiveAt || row.transaction_date > stats.lastActiveAt) {
        stats.lastActiveAt = row.transaction_date;
      }

      if (row.type === "INCOME") {
        stats.moneyIn += Number(row.total);
        stats.tips += Number(row.tip);
      } else if (row.type === "EXPENSE") {
        stats.expense += Number(row.total);
      }
    }

    stats.net = stats.moneyIn - stats.expense;

    const incomeRows = userRows.filter((row) => row.type === "INCOME");
    stats.visits = countDistinctVisits(toIncomeVisitRows(incomeRows));
    stats.customersHandled = new Set(
      incomeRows
        .map((row) => row.customer_id)
        .filter((customerId): customerId is string => Boolean(customerId)),
    ).size;
  }

  return { byUserId, unattributedEntries };
}

export class StaffStatsService {
  constructor(
    private readonly transactions: TransactionRepository,
    private readonly ownerGuard: OwnerGuard,
  ) {}

  async getStats(
    businessId: string,
    memberUserIds: string[],
    fromDate?: string,
    toDate?: string,
  ): Promise<StaffStatsResult> {
    await this.ownerGuard.requireOwner(businessId);

    const rows = await this.transactions.listStaffAttributionByBusinessId(
      businessId,
      { fromDate, toDate },
    );

    return computeStaffStats(rows, memberUserIds);
  }
}
