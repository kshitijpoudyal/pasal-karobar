"use client";

import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { useRef, useState } from "react";

import { PeriodPickerDialog } from "@/components/period-picker";
import type { PeriodPickerMode } from "@/components/period-picker";
import type { CalendarSystem } from "@/constants/calendar-system";
import { cn } from "@/lib/utils";
import {
  formatDashboardScrubberLabel,
  isDashboardAtLatest,
  resolveDashboardRange,
  stepDashboardAnchor,
  type DashboardGranularity,
} from "@/utils/date-ranges";

const GRANULARITIES: { id: DashboardGranularity; label: string }[] = [
  { id: "day", label: "Day" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
  { id: "year", label: "Year" },
];

type DashboardTimeNavigatorProps = {
  granularity: DashboardGranularity;
  anchorDate: Date;
  timeZone: string;
  calendarSystem: CalendarSystem;
  onGranularityChange: (value: DashboardGranularity) => void;
  onAnchorChange: (date: Date) => void;
  minSelectableDate?: Date | null;
  onRefreshStats?: () => void;
  isRefreshingStats?: boolean;
};

export function DashboardTimeNavigator({
  granularity,
  anchorDate,
  timeZone,
  calendarSystem,
  onGranularityChange,
  onAnchorChange,
  minSelectableDate = null,
  onRefreshStats,
  isRefreshingStats = false,
}: DashboardTimeNavigatorProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const periodTriggerRef = useRef<HTMLDivElement>(null);
  const range = resolveDashboardRange(
    granularity,
    anchorDate,
    new Date(),
    timeZone,
    calendarSystem,
  );
  const scrubberLabel = formatDashboardScrubberLabel(
    granularity,
    anchorDate,
    range,
    timeZone,
    calendarSystem,
  );
  const atLatest = isDashboardAtLatest(
    granularity,
    anchorDate,
    new Date(),
    timeZone,
    calendarSystem,
  );

  function step(direction: -1 | 1) {
    onAnchorChange(
      stepDashboardAnchor(granularity, anchorDate, direction, timeZone, calendarSystem),
    );
  }

  const pickerMode = granularity as PeriodPickerMode;

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        <div
          className="flex w-full rounded-full border border-outline-variant bg-surface-container-lowest p-1.5 lg:w-1/2 lg:max-w-none"
          role="tablist"
          aria-label="Dashboard period"
        >
          {GRANULARITIES.map(({ id, label }) => {
            const selected = granularity === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onGranularityChange(id)}
                className={cn(
                  "min-w-0 flex-1 rounded-full py-2 text-center text-sm font-medium transition-colors",
                  selected
                    ? "bg-primary text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:bg-surface-container-low",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex max-w-full items-center gap-2 self-start lg:ml-auto lg:shrink-0">
          {onRefreshStats ? (
            <button
              type="button"
              aria-label="Refresh stats"
              disabled={isRefreshingStats}
              onClick={onRefreshStats}
              className="flex size-10 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface-variant transition-colors hover:bg-surface-container-low disabled:opacity-50"
            >
              <RefreshCw
                className={cn("size-4", isRefreshingStats && "animate-spin")}
                strokeWidth={1.75}
              />
            </button>
          ) : null}
          <div
            ref={periodTriggerRef}
            className="inline-flex w-fit min-w-0 items-center rounded-full border border-outline-variant bg-surface-container-lowest p-1.5"
          >
            <button
              type="button"
              aria-label="Previous period"
              onClick={() => step(-1)}
              className="flex size-9 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-low"
            >
              <ChevronLeft className="size-4" strokeWidth={1.75} />
            </button>

            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="font-headline min-w-0 rounded-full px-1.5 py-2 sm:px-4 text-sm font-medium text-on-surface transition-colors hover:bg-surface-container-low"
              aria-label="Choose period"
            >
              <span className="block leading-tight sm:whitespace-nowrap">
                {scrubberLabel}
              </span>
            </button>

            <button
              type="button"
              aria-label="Next period"
              disabled={atLatest}
              onClick={() => step(1)}
              className="flex size-9 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-low disabled:opacity-30"
            >
              <ChevronRight className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>

      {pickerOpen ? (
        <PeriodPickerDialog
          open
          mode={pickerMode}
          anchorDate={anchorDate}
          anchorRef={periodTriggerRef}
          minSelectableDate={minSelectableDate}
          calendarSystem={calendarSystem}
          timeZone={timeZone}
          onClose={() => setPickerOpen(false)}
          onApply={(date) => onAnchorChange(date)}
        />
      ) : null}
    </>
  );
}
