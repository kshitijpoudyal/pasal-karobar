"use client";

import type { KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

type SegmentedTabsProps<T extends string> = {
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Read out by screen readers as the name of the group. */
  label: string;
  size?: "default" | "sm";
  className?: string;
};

/** Equal-width choices with a highlight that slides to the selected one. */
export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  label,
  size = "default",
  className,
}: SegmentedTabsProps<T>) {
  const index = Math.max(
    options.findIndex((option) => option.id === value),
    0,
  );

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = (index + step + options.length) % options.length;
    const option = options[next];
    if (!option) return;
    onChange(option.id);
    event.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")[next]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={handleKeyDown}
      className={cn("rounded-full bg-surface-container p-1", className)}
    >
      <div className="relative flex">
        <span
          aria-hidden
          className="slide-thumb absolute inset-y-0 left-0 rounded-full bg-primary"
          style={{ width: `${100 / options.length}%`, translate: `${index * 100}% 0` }}
        />
        {options.map((option, i) => (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            tabIndex={i === index ? 0 : -1}
            onClick={() => onChange(option.id)}
            className={cn(
              "relative min-w-0 flex-1 rounded-full px-2 text-center font-medium transition-colors duration-200",
              size === "sm" ? "py-1.5 text-xs" : "py-2.5 text-sm",
              i === index
                ? "text-on-primary"
                : "text-on-surface-variant hover:text-on-surface",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
