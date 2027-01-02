"use client";

import { Scissors, Sparkles, UserRound } from "lucide-react";

import { useAmountFormat } from "@/hooks/use-amount-format";
import { MonthDayHeatmapCard } from "@/features/dashboard/components/month-day-heatmap-card";
import type { MonthDayHeatmap } from "@/services/dashboard-summary";
import { cn } from "@/lib/utils";

type TopService = { name: string; total: number };

type DashboardBottomSectionProps = {
  topServices?: TopService[];
  monthDayHeatmap?: MonthDayHeatmap | null;
};

export function DashboardBottomSection({
  topServices = [],
  monthDayHeatmap = null,
}: DashboardBottomSectionProps) {
  const { formatCompactNpr } = useAmountFormat();
  const rows = topServices.slice(0, 3);
  const icons = [Scissors, UserRound, Sparkles];

  return (
    <section
      className={cn(
        "hidden grid-cols-1 gap-6 lg:grid xl:gap-8",
        monthDayHeatmap && "xl:grid-cols-2",
      )}
    >
      <div className="squircle min-w-0 bg-surface-container-low p-6 xl:p-10">
        <h3 className="font-headline-md text-headline-md mb-8 text-on-surface">
          Premium Services
        </h3>
        <div className="space-y-4">
          {rows.length === 0 ? (
            <p className="text-sm text-on-surface-variant">No service revenue yet.</p>
          ) : (
            rows.map(({ name, total }, index) => {
              const Icon = icons[index] ?? Scissors;
              return (
                <div
                  key={name}
                  className="squircle flex items-center justify-between bg-surface-container p-5"
                >
                  <div className="flex items-center gap-4">
                    <div className="squircle flex size-12 items-center justify-center bg-primary/10 text-primary">
                      <Icon className="size-6" strokeWidth={1.75} />
                    </div>
                    <span className="min-w-0 truncate font-bold text-on-surface">
                      {name}
                    </span>
                  </div>
                  <span className="font-bold text-primary">
                    {formatCompactNpr(total)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {monthDayHeatmap ? <MonthDayHeatmapCard heatmap={monthDayHeatmap} /> : null}
    </section>
  );
}
