"use client";

import type { CalendarSystem } from "@/constants/calendar-system";
import { useAmountFormat } from "@/hooks/use-amount-format";
import { cn } from "@/lib/utils";
import type { StaffMemberStats } from "@/services/staff-stats.service";
import { dateKeyInTimeZone, formatTimeInBusinessZone } from "@/utils/business-datetime";
import { formatDateKeyForDisplay } from "@/utils/format-date-key";

type StaffMemberStatsProps = {
  stats: StaffMemberStats | undefined;
  isLoading?: boolean;
  timeZone: string;
  calendarSystem: CalendarSystem;
};

function StatCell({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-0.5 rounded-xl bg-surface-container-low px-3 py-2.5",
        className,
      )}
    >
      <span className="text-[10px] font-semibold tracking-wide text-on-surface-variant uppercase">
        {label}
      </span>
      <span className="truncate font-headline text-base font-semibold text-on-surface">
        {value}
      </span>
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="mt-4 grid grid-cols-3 gap-2">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="h-14 animate-pulse rounded-xl bg-surface-container-high/60"
        />
      ))}
      <div className="col-span-3 mt-1 h-4 w-3/4 animate-pulse rounded bg-surface-container-high/40" />
    </div>
  );
}

function formatLastActive(
  iso: string,
  timeZone: string,
  calendarSystem: CalendarSystem,
): string {
  const dateKey = dateKeyInTimeZone(iso, timeZone);
  const dateLabel = formatDateKeyForDisplay(dateKey, calendarSystem, "short");
  const timeLabel = formatTimeInBusinessZone(iso, timeZone);
  return `${dateLabel} · ${timeLabel}`;
}

export function StaffMemberStatsPanel({
  stats,
  isLoading = false,
  timeZone,
  calendarSystem,
}: StaffMemberStatsProps) {
  const { formatNpr, formatNprNumber } = useAmountFormat();

  if (isLoading) {
    return <StatsSkeleton />;
  }

  const resolved = stats ?? {
    userId: "",
    moneyIn: 0,
    expense: 0,
    net: 0,
    customersHandled: 0,
    visits: 0,
    tips: 0,
    entries: 0,
    lastActiveAt: null,
  };

  const secondaryParts = [
    `${resolved.visits} visit${resolved.visits === 1 ? "" : "s"}`,
    `${formatNpr(resolved.tips)} tips`,
    `${resolved.entries} entr${resolved.entries === 1 ? "y" : "ies"}`,
  ];

  if (resolved.lastActiveAt) {
    secondaryParts.push(
      `Last active ${formatLastActive(resolved.lastActiveAt, timeZone, calendarSystem)}`,
    );
  }

  return (
    <div className="mt-4 space-y-2">
      <div className="grid grid-cols-3 gap-2">
        <StatCell label="Money In" value={formatNpr(resolved.moneyIn)} />
        <StatCell label="Expense" value={formatNpr(resolved.expense)} />
        <StatCell
          label="Customers"
          value={String(resolved.customersHandled)}
        />
      </div>
      <p className="text-xs text-on-surface-variant">
        <span className="hidden sm:inline">{secondaryParts.join(" · ")}</span>
        <span className="sm:hidden">
          {resolved.visits} visits · {formatNprNumber(resolved.tips)} tips ·{" "}
          {resolved.entries} entries
          {resolved.lastActiveAt
            ? ` · Active ${formatDateKeyForDisplay(
                dateKeyInTimeZone(resolved.lastActiveAt, timeZone),
                calendarSystem,
                "short",
              )}`
            : null}
        </span>
      </p>
    </div>
  );
}
