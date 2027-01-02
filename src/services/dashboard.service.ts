import type { BusinessService } from "@/services/business.service";
import type { CustomerService } from "@/services/customer.service";
import {
  resolveCalendarSystem,
  type CalendarSystem,
} from "@/constants/calendar-system";
import { computeCustomerPeriodInsights } from "@/services/customer-analytics.service";
import type { TransactionService } from "@/services/transaction.service";
import type { ServiceCatalogService } from "@/services/service-catalog.service";
import type { Transaction } from "@/types/database";
import type { DashboardGranularity } from "@/utils/date-ranges";
import { resolvePriorDashboardRange } from "@/utils/date-ranges";
import {
  businessTodayDateKey,
  dateKeyInTimeZone,
  DEFAULT_BUSINESS_TIMEZONE,
  hourInTimeZone,
  logTimezoneFormatMismatch,
  resolveBusinessTimeZone,
  startOfZonedDay,
  zonedPeriodBounds,
} from "@/utils/business-datetime";
import {
  calendarParts,
  formatAdDateKey,
  formatMonthName,
  formatMonthYear,
  monthGrid,
  monthStartsInYear,
  periodBounds,
} from "@/utils/calendar";
import { addDaysToDateKey, daysBetweenDateKeys, eachDateKey } from "@/utils/date-key";
import { formatDateKeyForDisplay } from "@/utils/format-date-key";
import { formatWeekday, formatWeekdayShort } from "@/utils/nepali-calendar";
import { format, min, parseISO } from "date-fns";

export type { TrajectoryPoint } from "@/services/dashboard-summary";
export type {
  BusiestDayOfWeekInsight,
  BusiestWeekOfMonthInsight,
  BusiestHourRangeInsight,
  PeakAnalysisInsights,
} from "@/services/peak-analysis";
export type {
  DashboardSummary,
  DashboardSummaryParams,
  MonthDayHeatmap,
  MonthHeatmapDay,
} from "@/services/dashboard-summary";
export {
  EMPTY_DASHBOARD_SUMMARY,
  normalizeDashboardSummary,
} from "@/services/dashboard-summary";

import type {
  BusiestDayOfWeekInsight,
  BusiestWeekOfMonthInsight,
  BusiestHourRangeInsight,
  PeakAnalysisInsights,
} from "@/services/peak-analysis";
import type {
  DashboardSummary,
  DashboardSummaryParams,
  MonthDayHeatmap,
  MonthHeatmapDay,
  PeriodComparison,
  TrajectoryPoint,
} from "@/services/dashboard-summary";

function sumByType(transactions: Transaction[], type: "INCOME" | "EXPENSE") {
  return transactions
    .filter((tx) => tx.type === type)
    .reduce((sum, tx) => sum + Number(tx.total), 0);
}

function addToBucket(bucket: { income: number; expense: number }, tx: Transaction) {
  if (tx.type === "INCOME") bucket.income += Number(tx.total);
  else bucket.expense += Number(tx.total);
}

function filterTransactionsInRange(
  transactions: Transaction[],
  fromIso: string,
  toIso: string,
): Transaction[] {
  return transactions.filter(
    (tx) => tx.transaction_date >= fromIso && tx.transaction_date <= toIso,
  );
}

export function buildMonthDayHeatmap(
  transactions: Transaction[],
  referenceDate: Date,
  timeZone: string = DEFAULT_BUSINESS_TIMEZONE,
  calendarSystem: CalendarSystem = "AD",
): MonthDayHeatmap {
  const refKey = dateKeyInTimeZone(referenceDate.toISOString(), timeZone);
  const bounds = periodBounds("month", refKey, calendarSystem);

  const byDate = new Map<string, { visitCount: number; revenue: number }>();
  for (const tx of transactions) {
    if (tx.type !== "INCOME") continue;
    const key = dateKeyInTimeZone(tx.transaction_date, timeZone);
    if (key < bounds.fromKey || key > bounds.toKey) continue;
    const bucket = byDate.get(key) ?? { visitCount: 0, revenue: 0 };
    bucket.visitCount += 1;
    bucket.revenue += Number(tx.total);
    byDate.set(key, bucket);
  }

  const days = monthGrid(refKey, calendarSystem).map((key): MonthHeatmapDay => {
    if (key < bounds.fromKey || key > bounds.toKey) {
      return { dateKey: "", dayOfMonth: 0, visitCount: 0, revenue: 0, inMonth: false };
    }
    return {
      dateKey: key,
      dayOfMonth: calendarParts(key, calendarSystem).day,
      visitCount: byDate.get(key)?.visitCount ?? 0,
      revenue: byDate.get(key)?.revenue ?? 0,
      inMonth: true,
    };
  });

  return { monthLabel: formatMonthYear(bounds.fromKey, calendarSystem), days };
}

function findBusiestContiguousHourRange(hourCounts: number[]): {
  start: number;
  endExclusive: number;
  visits: number;
} {
  let bestSum = 0;
  let bestStart = 0;
  let bestEndExclusive = 0;

  let runSum = 0;
  let runStart = 0;

  for (let h = 0; h < 24; h += 1) {
    const count = hourCounts[h] ?? 0;
    if (count === 0) {
      runSum = 0;
      runStart = h + 1;
      continue;
    }
    if (runSum === 0) runStart = h;
    runSum += count;
    if (
      runSum > bestSum ||
      (runSum === bestSum && h + 1 - runStart < bestEndExclusive - bestStart)
    ) {
      bestSum = runSum;
      bestStart = runStart;
      bestEndExclusive = h + 1;
    }
  }

  if (bestSum > 0) {
    return { start: bestStart, endExclusive: bestEndExclusive, visits: bestSum };
  }

  let peakHour = 0;
  let peakCount = 0;
  for (let h = 0; h < 24; h += 1) {
    const count = hourCounts[h] ?? 0;
    if (count > peakCount) {
      peakCount = count;
      peakHour = h;
    }
  }
  if (peakCount === 0) {
    return { start: 0, endExclusive: 0, visits: 0 };
  }
  return {
    start: peakHour,
    endExclusive: peakHour + 1,
    visits: peakCount,
  };
}

function findBestHourWindow(hourCounts: number[]): {
  start: number;
  end: number;
  visits: number;
} {
  const range = findBusiestContiguousHourRange(hourCounts);
  return {
    start: range.start,
    end: range.endExclusive,
    visits: range.visits,
  };
}

function formatHourLabel(hour: number): string {
  const h = hour >= 24 ? 0 : Math.max(0, hour);
  return format(new Date(2020, 0, 1, h, 0), "h:mm a");
}

function formatHourEndLabel(hour: number): string {
  const h = hour >= 24 ? 0 : Math.max(0, hour);
  return format(new Date(2020, 0, 1, h, 59), "h:mm a");
}

type VisitStats = { visits: number; revenue: number };

function isBusier(a: VisitStats, b: VisitStats): boolean {
  return a.visits > b.visits || (a.visits === b.visits && a.revenue > b.revenue);
}

function formatDayRange(
  fromKey: string,
  toKey: string,
  calendarSystem: CalendarSystem,
): string {
  const label = (key: string) =>
    calendarSystem === "BS"
      ? formatDateKeyForDisplay(key, calendarSystem, "short")
      : formatAdDateKey(key, "MMM d");
  return fromKey === toKey ? label(fromKey) : `${label(fromKey)} – ${label(toKey)}`;
}

export function buildPeakAnalysisInsights(
  transactions: Transaction[],
  periodToIso: string,
  timeZone: string = DEFAULT_BUSINESS_TIMEZONE,
  calendarSystem: CalendarSystem = "AD",
): PeakAnalysisInsights {
  const empty: PeakAnalysisInsights = {
    busiestDayOfWeek: null,
    busiestWeekOfMonth: null,
    busiestHourRange: null,
  };

  const incomeTx = transactions.filter((tx) => tx.type === "INCOME");
  if (incomeTx.length === 0) return empty;

  const periodVisitCount = incomeTx.length;

  // Busiest day of week (by visit count in period)
  const byWeekday = new Map<string, { visits: number; revenue: number }>();
  for (const tx of incomeTx) {
    const weekday = formatWeekday(dateKeyInTimeZone(tx.transaction_date, timeZone));
    const bucket = byWeekday.get(weekday) ?? { visits: 0, revenue: 0 };
    bucket.visits += 1;
    bucket.revenue += Number(tx.total);
    byWeekday.set(weekday, bucket);
  }
  const [peakWeekday, peakWeekdayStats] = [...byWeekday].reduce((best, entry) =>
    isBusier(entry[1], best[1]) ? entry : best,
  );
  const busiestDayOfWeek: BusiestDayOfWeekInsight = {
    dayLabel: peakWeekday,
    visitCount: peakWeekdayStats.visits,
    revenue: peakWeekdayStats.revenue,
    periodVisitCount,
  };

  // Busiest seven days of the month the period ends in, counted from the 1st
  const month = periodBounds(
    "month",
    dateKeyInTimeZone(periodToIso, timeZone),
    calendarSystem,
  );
  const weekStats = Array.from({ length: 5 }, () => ({ visits: 0, revenue: 0 }));
  for (const tx of incomeTx) {
    const key = dateKeyInTimeZone(tx.transaction_date, timeZone);
    if (key < month.fromKey || key > month.toKey) continue;
    const bucket = weekStats[Math.floor(daysBetweenDateKeys(month.fromKey, key) / 7)];
    if (!bucket) continue;
    bucket.visits += 1;
    bucket.revenue += Number(tx.total);
  }
  const peakWeek = weekStats.reduce((best, stats) =>
    isBusier(stats, best) ? stats : best,
  );
  let busiestWeekOfMonth: BusiestWeekOfMonthInsight | null = null;
  if (peakWeek.visits > 0) {
    const weekIndex = weekStats.indexOf(peakWeek);
    const fromKey = addDaysToDateKey(month.fromKey, weekIndex * 7);
    const weekEnd = addDaysToDateKey(fromKey, 6);
    busiestWeekOfMonth = {
      weekLabel: `W${weekIndex + 1}`,
      rangeLabel: formatDayRange(
        fromKey,
        weekEnd < month.toKey ? weekEnd : month.toKey,
        calendarSystem,
      ),
      monthLabel: formatMonthYear(month.fromKey, calendarSystem),
      visitCount: peakWeek.visits,
      revenue: peakWeek.revenue,
    };
  }

  // Busiest hour range (period-wide)
  const hourCounts = new Array<number>(24).fill(0);
  for (const tx of incomeTx) {
    const hour = hourInTimeZone(tx.transaction_date, timeZone);
    hourCounts[hour] = (hourCounts[hour] ?? 0) + 1;
  }
  const hourWindow = findBestHourWindow(hourCounts);
  const lastHourInWindow = Math.min(Math.max(0, hourWindow.end - 1), 23);
  const busiestHourRange: BusiestHourRangeInsight | null =
    hourWindow.visits > 0
      ? {
          windowStart: formatHourLabel(hourWindow.start),
          windowEnd: formatHourEndLabel(lastHourInWindow),
          visitCount: hourWindow.visits,
          periodVisitCount,
        }
      : null;

  return {
    busiestDayOfWeek,
    busiestWeekOfMonth,
    busiestHourRange,
  };
}

function aggregatePeriodMetrics(transactions: Transaction[]) {
  let revenue = 0;
  let expenses = 0;
  let patronCount = 0;
  for (const tx of transactions) {
    if (tx.type === "INCOME") {
      revenue += Number(tx.total);
      patronCount += 1;
    } else {
      expenses += Number(tx.total);
    }
  }
  return {
    revenue,
    expenses,
    profit: revenue - expenses,
    patronCount,
  };
}

export function buildPerformanceTrajectory(
  granularity: DashboardGranularity,
  fromIso: string,
  toIso: string,
  transactions: Transaction[],
  timeZone: string = DEFAULT_BUSINESS_TIMEZONE,
  calendarSystem: CalendarSystem = "AD",
): TrajectoryPoint[] {
  const fromKey = dateKeyInTimeZone(fromIso, timeZone);
  const toKey = dateKeyInTimeZone(toIso, timeZone);

  if (granularity === "day") {
    const buckets: TrajectoryPoint[] = Array.from({ length: 24 }, (_, hour) => ({
      id: `hour-${hour}`,
      label: format(new Date(2020, 0, 1, hour), "ha"),
      income: 0,
      expense: 0,
    }));
    for (const tx of transactions) {
      const hour = hourInTimeZone(tx.transaction_date, timeZone);
      const bucket = buckets[hour];
      if (bucket) addToBucket(bucket, tx);
    }
    return buckets.filter((bucket) => bucket.income > 0 || bucket.expense > 0);
  }

  if (granularity === "week") {
    return eachDateKey(fromKey, toKey).map((key) => {
      const dayTx = transactions.filter(
        (tx) => dateKeyInTimeZone(tx.transaction_date, timeZone) === key,
      );
      return {
        id: key,
        label: formatWeekdayShort(key),
        income: sumByType(dayTx, "INCOME"),
        expense: sumByType(dayTx, "EXPENSE"),
      };
    });
  }

  if (granularity === "month") {
    const monthBounds = periodBounds("month", toKey, calendarSystem);
    return eachDateKey(monthBounds.fromKey, toKey).map((key) => {
      const dayTx = transactions.filter(
        (tx) => dateKeyInTimeZone(tx.transaction_date, timeZone) === key,
      );
      return {
        id: key,
        label: String(calendarParts(key, calendarSystem).day),
        income: sumByType(dayTx, "INCOME"),
        expense: sumByType(dayTx, "EXPENSE"),
      };
    });
  }

  return monthStartsInYear(fromKey, calendarSystem).map((monthKey) => {
    const month = periodBounds("month", monthKey, calendarSystem);
    const monthTx = transactions.filter((tx) => {
      const key = dateKeyInTimeZone(tx.transaction_date, timeZone);
      return (
        key >= month.fromKey && key <= month.toKey && key >= fromKey && key <= toKey
      );
    });
    const parts = calendarParts(monthKey, calendarSystem);
    return {
      id: `${parts.year}-${String(parts.month).padStart(2, "0")}`,
      label: formatMonthName(monthKey, calendarSystem, "short"),
      income: sumByType(monthTx, "INCOME"),
      expense: sumByType(monthTx, "EXPENSE"),
    };
  });
}

export class DashboardService {
  constructor(
    private readonly transactionService: TransactionService,
    private readonly serviceCatalogService: ServiceCatalogService,
    private readonly businessService: BusinessService,
    private readonly customerService: CustomerService,
  ) {}

  async getSummary(
    businessId: string,
    params: DashboardSummaryParams = {},
  ): Promise<DashboardSummary> {
    const business = await this.businessService.getById(businessId);
    const timeZone = resolveBusinessTimeZone(business?.timezone);
    const calendarSystem = resolveCalendarSystem(business?.calendar_system);

    const now = new Date();
    const defaultDay = zonedPeriodBounds("day", now, timeZone, now, calendarSystem);
    const granularity: DashboardGranularity = params.granularity ?? "week";
    let periodFromIso = params.from ?? defaultDay.from;
    let periodToIso = params.to ?? defaultDay.to;

    if (granularity === "month") {
      const anchorDate = parseISO(periodToIso);
      const normalized = zonedPeriodBounds(
        "month",
        anchorDate,
        timeZone,
        now,
        calendarSystem,
      );
      periodFromIso = normalized.from;
      periodToIso = normalized.to;
    }

    const heatmapAnchor = parseISO(periodToIso);

    const anchorForPrior = parseISO(periodToIso);
    const priorRange = resolvePriorDashboardRange(
      granularity,
      anchorForPrior,
      now,
      timeZone,
      calendarSystem,
    );

    const fetchFromIso = min([
      parseISO(periodFromIso),
      parseISO(priorRange.from),
    ]).toISOString();

    const [transactions, services, earliestTransactionDate, prePeriodIncomeSummary] =
      await Promise.all([
        this.transactionService.listByBusinessId(businessId, {
          fromDate: fetchFromIso,
          toDate: periodToIso,
        }),
        this.serviceCatalogService.listByBusinessId(businessId),
        this.transactionService.findEarliestTransactionDate(businessId),
        this.transactionService.listIncomeSummaryByBusinessId(businessId, {
          toDateExclusive: periodFromIso,
        }),
      ]);

    const periodTransactions = filterTransactionsInRange(
      transactions,
      periodFromIso,
      periodToIso,
    );

    if (periodTransactions[0]) {
      logTimezoneFormatMismatch(
        periodTransactions[0].transaction_date,
        timeZone,
        "dashboard-getSummary",
      );
    }

    const priorTransactions = filterTransactionsInRange(
      transactions,
      priorRange.from,
      priorRange.to,
    );

    const serviceNames = new Map(services.map((s) => [s.id, s.name]));

    const periodMetrics = aggregatePeriodMetrics(periodTransactions);
    const revenue = periodMetrics.revenue;
    const expenses = periodMetrics.expenses;
    const patronCount = periodMetrics.patronCount;
    const serviceTotals = new Map<string, number>();
    const todayStart = startOfZonedDay(
      businessTodayDateKey(timeZone, now),
      timeZone,
    ).toISOString();

    let dailyNetRevenue = 0;

    for (const tx of periodTransactions) {
      if (tx.type === "INCOME" && tx.service_id) {
        const name = serviceNames.get(tx.service_id) ?? "Service";
        serviceTotals.set(name, (serviceTotals.get(name) ?? 0) + Number(tx.total));
      }
      if (tx.transaction_date >= todayStart) {
        dailyNetRevenue += tx.type === "INCOME" ? Number(tx.total) : -Number(tx.total);
      }
    }

    const priorMetrics = aggregatePeriodMetrics(priorTransactions);
    const netDelta = periodMetrics.profit - priorMetrics.profit;
    const periodComparison: PeriodComparison = {
      priorFrom: priorRange.from,
      priorTo: priorRange.to,
      priorNet: priorMetrics.profit,
      netDelta,
      netDeltaPercent:
        priorMetrics.profit !== 0
          ? (netDelta / Math.abs(priorMetrics.profit)) * 100
          : null,
    };

    const serviceRevenue = [...serviceTotals.entries()]
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total);

    const top = serviceRevenue[0];

    const trajectory = buildPerformanceTrajectory(
      granularity,
      periodFromIso,
      periodToIso,
      periodTransactions,
      timeZone,
      calendarSystem,
    );

    const peakAnalysis = buildPeakAnalysisInsights(
      periodTransactions,
      periodToIso,
      timeZone,
      calendarSystem,
    );
    const monthDayHeatmap =
      granularity === "month"
        ? buildMonthDayHeatmap(transactions, heatmapAnchor, timeZone, calendarSystem)
        : null;

    const customerInsights = computeCustomerPeriodInsights(
      [
        ...prePeriodIncomeSummary,
        ...periodTransactions
          .filter((tx) => tx.type === "INCOME")
          .map((tx) => ({
            id: tx.id,
            customer_id: tx.customer_id,
            total: Number(tx.total),
            transaction_date: tx.transaction_date,
          })),
      ],
      periodFromIso,
      periodToIso,
    );

    return {
      revenue,
      expenses,
      profit: periodMetrics.profit,
      patronCount,
      averageSale: patronCount > 0 ? revenue / patronCount : 0,
      dailyNetRevenue,
      topServiceName: top?.name ?? null,
      topServiceCount: serviceRevenue.length,
      serviceRevenue,
      trajectory,
      peakAnalysis,
      monthDayHeatmap,
      periodComparison,
      earliestTransactionDate,
      customerInsights,
    };
  }
}

export { groupTransactionsByDay } from "@/utils/group-transactions-by-day";
