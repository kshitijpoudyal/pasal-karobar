"use client";

import { useMemo, useState } from "react";

import { Card } from "@/components/ui/card";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import type { CalendarSystem } from "@/constants/calendar-system";
import type { MonthDayHeatmap } from "@/services/dashboard-summary";
import { useAmountFormat } from "@/hooks/use-amount-format";
import { useBusinessDateSettings } from "@/hooks/use-business-date-settings";
import { formatDateKeyForDisplay } from "@/utils/format-date-key";
import { cn } from "@/lib/utils";

type HeatmapMetric = "visits" | "revenue";

const METRICS = [
  { id: "visits", label: "Most visits" },
  { id: "revenue", label: "Most income" },
] as const;

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

type MonthDayHeatmapCardProps = {
  heatmap: MonthDayHeatmap | null;
};

export function MonthDayHeatmapCard({ heatmap }: MonthDayHeatmapCardProps) {
  const { calendarSystem } = useBusinessDateSettings();
  const [metric, setMetric] = useState<HeatmapMetric>("visits");

  const { maxValue, peakDateKey, hasActivity } = useMemo(() => {
    if (!heatmap) {
      return { maxValue: 1, peakDateKey: null as string | null, hasActivity: false };
    }
    const inMonth = heatmap.days.filter((d) => d.inMonth);
    let max = 0;
    let peak: string | null = null;
    for (const day of inMonth) {
      const value = metric === "visits" ? day.visitCount : day.revenue;
      if (value > max) {
        max = value;
        peak = day.dateKey;
      }
    }
    return {
      maxValue: Math.max(max, 1),
      peakDateKey: peak,
      hasActivity: max > 0,
    };
  }, [heatmap, metric]);

  if (!heatmap) {
    return (
      <Card>
        <h3 className="font-headline-md text-headline-md mb-4 text-on-surface">
          Monthly Activity
        </h3>
        <p className="text-sm text-on-surface-variant">No calendar data available.</p>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="mb-6 flex flex-col gap-4">
        <div>
          <h3 className="font-headline-md text-headline-md text-on-surface">
            Monthly Activity
          </h3>
          <p className="text-sm text-on-surface-variant">{heatmap.monthLabel}</p>
        </div>
        <SegmentedTabs
          options={METRICS}
          value={metric}
          onChange={setMetric}
          label="What the colours show"
          size="sm"
        />
      </div>

      {!hasActivity ? (
        <p className="text-sm text-on-surface-variant">No income this month yet.</p>
      ) : (
        <>
          <div className="mb-2 grid grid-cols-7 gap-1.5">
            {WEEKDAY_LABELS.map((label) => (
              <span
                key={label}
                className="text-label-sm text-center font-bold text-on-surface-variant"
              >
                {label}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 overflow-hidden sm:gap-1.5">
            {heatmap.days.map((day, index) => (
              <HeatmapCell
                key={day.inMonth ? day.dateKey : `pad-${index}`}
                day={day}
                metric={metric}
                maxValue={maxValue}
                isPeak={day.inMonth && day.dateKey === peakDateKey}
                calendarSystem={calendarSystem}
              />
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

function HeatmapCell({
  day,
  metric,
  maxValue,
  isPeak,
  calendarSystem,
}: {
  day: MonthDayHeatmap["days"][number];
  metric: HeatmapMetric;
  maxValue: number;
  isPeak: boolean;
  calendarSystem: CalendarSystem;
}) {
  const { formatCompactNpr } = useAmountFormat();

  if (!day.inMonth) {
    return <div className="aspect-square min-h-7" aria-hidden />;
  }

  const value = metric === "visits" ? day.visitCount : day.revenue;
  const intensity = value / maxValue;
  const labelDate = formatDateKeyForDisplay(day.dateKey, calendarSystem, "long");
  const customerLabel =
    day.visitCount === 1 ? "1 customer" : `${day.visitCount} customers`;
  const ariaLabel = `${labelDate}: ${customerLabel}, ${formatCompactNpr(day.revenue)} income`;

  const hasValue = value > 0;
  const textClass = hasValue
    ? intensity >= 0.45
      ? "text-on-primary"
      : "text-on-surface"
    : "text-on-surface-variant/50";

  return (
    <div className="group/cell relative aspect-square min-h-7">
      <div
        className={cn(
          "squircle flex size-full items-center justify-center text-xs font-bold transition-colors",
          isPeak &&
            hasValue &&
            "ring-2 ring-primary ring-offset-1 ring-offset-surface-container-low",
          !hasValue && "bg-surface-container-high",
          textClass,
        )}
        style={
          hasValue
            ? {
                backgroundColor: `color-mix(in oklch, var(--color-primary) ${Math.round(20 + intensity * 80)}%, transparent)`,
              }
            : undefined
        }
        aria-label={ariaLabel}
      >
        {day.dayOfMonth}
      </div>
      {hasValue ? (
        <div
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-on-surface px-3 py-2 text-left shadow-lg group-hover/cell:block"
        >
          <p className="text-xs font-bold text-surface-bright">{labelDate}</p>
          <p className="text-xs text-surface-container-lowest/90">{customerLabel}</p>
          <p className="text-xs font-semibold text-surface-bright">
            {formatCompactNpr(day.revenue)} income
          </p>
        </div>
      ) : null}
    </div>
  );
}
