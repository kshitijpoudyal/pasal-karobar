"use client";

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";

import {
  clampKey,
  isLastPage,
  moveCursor,
  pageSubtitle,
  pageTitle,
  pickerCells,
  shiftPage,
  VIEW_FOR_MODE,
  ZOOM_IN,
  ZOOM_OUT,
  type PeriodPickerMode,
  type PickerCell,
  type PickerView,
} from "@/components/period-picker/period-picker-utils";
import { Button } from "@/components/ui/button";
import type { CalendarSystem } from "@/constants/calendar-system";
import { useEscapeKey } from "@/hooks/use-modal-dismiss";
import { cn } from "@/lib/utils";
import {
  businessTodayDateKey,
  dateKeyInTimeZone,
  DEFAULT_BUSINESS_TIMEZONE,
  startOfZonedDay,
} from "@/utils/business-datetime";
import { weekdayHeaders } from "@/utils/calendar";
import { BS_MIN_DATE_KEY } from "@/utils/nepali-calendar";

export type PeriodPickerDialogProps = {
  mode: PeriodPickerMode;
  anchorDate: Date;
  onClose: () => void;
  onApply: (date: Date) => void;
  /** The picker opens below this element, left-aligned. */
  anchorRef: RefObject<HTMLElement | null>;
  /** First calendar day that may be selected (start of oldest transaction). */
  minSelectableDate?: Date | null;
  calendarSystem?: CalendarSystem;
  timeZone?: string;
};

const PICKER_WIDTH_PX = 336;
const MARGIN_PX = 12;

const PICKER_LABELS: Record<PeriodPickerMode, { title: string; current: string }> = {
  day: { title: "Choose a day", current: "Today" },
  week: { title: "Choose a week", current: "This week" },
  month: { title: "Choose a month", current: "This month" },
  year: { title: "Choose a year", current: "This year" },
};

const PAGE_LABELS: Record<PickerView, string> = {
  days: "month",
  months: "year",
  years: "12 years",
};

/** Keeps the panel under its anchor, and moves it up when the screen is short. */
function usePanelPosition(
  anchorRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLDivElement | null>,
) {
  useLayoutEffect(() => {
    function update() {
      const anchor = anchorRef.current?.getBoundingClientRect();
      const panel = panelRef.current;
      if (!anchor || !panel) return;
      const maxLeft = window.innerWidth - panel.offsetWidth - MARGIN_PX;
      const maxTop = window.innerHeight - panel.offsetHeight - MARGIN_PX;
      panel.style.left = `${Math.max(MARGIN_PX, Math.min(anchor.left, maxLeft))}px`;
      panel.style.top = `${Math.max(MARGIN_PX, Math.min(anchor.bottom + 8, maxTop))}px`;
    }

    update();
    const observer = new ResizeObserver(update);
    if (panelRef.current) observer.observe(panelRef.current);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [anchorRef, panelRef]);
}

/** Tab stays inside the panel while it is open. */
function trapTab(event: KeyboardEvent, panel: HTMLElement | null) {
  const stops = [
    ...(panel?.querySelectorAll<HTMLElement>("button:not([tabindex='-1'])") ?? []),
  ].filter((el) => !(el as HTMLButtonElement).disabled);
  const first = stops[0];
  const last = stops.at(-1);
  if (!first || !last) return;
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

export function PeriodPickerDialog({
  mode,
  anchorDate,
  onClose,
  onApply,
  anchorRef,
  minSelectableDate = null,
  calendarSystem = "AD",
  timeZone = DEFAULT_BUSINESS_TIMEZONE,
}: PeriodPickerDialogProps) {
  const todayKey = businessTodayDateKey(timeZone);
  const limits = {
    minKey: minSelectableDate
      ? dateKeyInTimeZone(minSelectableDate.toISOString(), timeZone)
      : BS_MIN_DATE_KEY,
    maxKey: todayKey,
  };
  const selectedKey = clampKey(
    dateKeyInTimeZone(anchorDate.toISOString(), timeZone),
    limits,
  );

  const [view, setView] = useState<PickerView>(VIEW_FOR_MODE[mode]);
  // The page on screen is always the one that holds the cursor.
  const [cursorKey, setCursorKey] = useState(selectedKey);
  const [slide, setSlide] = useState<"back" | "forward" | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const focusCursor = useRef(true);
  const [opener] = useState(() => document.activeElement as HTMLElement | null);

  usePanelPosition(anchorRef, panelRef);
  useEscapeKey(true, onClose);

  useEffect(() => {
    if (!focusCursor.current) return;
    focusCursor.current = false;
    panelRef.current
      ?.querySelector<HTMLElement>("[data-cursor]")
      ?.focus({ preventScroll: true });
  });

  useEffect(() => () => opener?.focus({ preventScroll: true }), [opener]);

  const cells = pickerCells({
    view,
    mode,
    cursorKey,
    selectedKey,
    todayKey,
    limits,
    system: calendarSystem,
  });
  const title = pageTitle(view, cursorKey, calendarSystem);
  const subtitle = pageSubtitle(view, cursorKey, calendarSystem);
  const wider = ZOOM_OUT[view];
  const labels = PICKER_LABELS[mode];

  function moveTo(key: string) {
    const next = clampKey(key, limits);
    if (pageTitle(view, next, calendarSystem) !== title) {
      setSlide(next < cursorKey ? "back" : "forward");
    }
    setCursorKey(next);
  }

  function commit(key: string) {
    onApply(startOfZonedDay(key, timeZone));
    onClose();
  }

  function pick(cell: PickerCell) {
    if (view === VIEW_FOR_MODE[mode]) {
      commit(cell.key);
      return;
    }
    focusCursor.current = true;
    setSlide(null);
    setCursorKey(cell.isCursor ? cursorKey : cell.key);
    setView(ZOOM_IN[view]);
  }

  function handleGridKeyDown(event: KeyboardEvent) {
    const next = moveCursor(view, cursorKey, event.key, calendarSystem);
    if (!next) return;
    event.preventDefault();
    focusCursor.current = true;
    moveTo(next);
  }

  function pageButton(direction: -1 | 1) {
    const Icon = direction === -1 ? ChevronLeft : ChevronRight;
    return (
      <button
        type="button"
        aria-label={`${direction === -1 ? "Previous" : "Next"} ${PAGE_LABELS[view]}`}
        disabled={isLastPage(view, cursorKey, direction, calendarSystem, limits)}
        onClick={() => moveTo(shiftPage(view, cursorKey, direction, calendarSystem))}
        className="flex size-11 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container disabled:opacity-30"
      >
        <Icon className="size-5" strokeWidth={1.75} />
      </button>
    );
  }

  const heading = (
    <span aria-live="polite" className="flex flex-col items-center leading-tight">
      <span className="flex items-center gap-1 text-base font-semibold text-on-surface">
        {title}
        {wider ? <ChevronDown className="size-4" aria-hidden /> : null}
      </span>
      {subtitle ? (
        <span className="text-xs text-on-surface-variant">{subtitle}</span>
      ) : null}
    </span>
  );

  return createPortal(
    <div className="fixed inset-0 z-[200]" role="presentation">
      <button
        type="button"
        tabIndex={-1}
        className="absolute inset-0 bg-transparent"
        aria-label="Close picker"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={labels.title}
        style={{ width: PICKER_WIDTH_PX }}
        onKeyDown={(event) => {
          if (event.key === "Tab") trapTab(event, panelRef.current);
        }}
        className="picker-panel fixed flex max-h-[calc(100dvh-1.5rem)] max-w-[calc(100vw-1.5rem)] flex-col gap-2 overflow-x-hidden overflow-y-auto rounded-[20px] border border-outline-variant bg-surface-container-lowest p-3 shadow-natural-ink"
      >
        <div className="flex items-center justify-between">
          {pageButton(-1)}
          {wider ? (
            <button
              type="button"
              onClick={() => {
                setSlide(null);
                setView(wider);
              }}
              className="rounded-xl px-3 py-1.5 transition-colors hover:bg-surface-container"
            >
              {heading}
            </button>
          ) : (
            heading
          )}
          {pageButton(1)}
        </div>

        {view === "days" ? (
          <div className="grid grid-cols-7" aria-hidden>
            {weekdayHeaders(calendarSystem).map((label) => (
              <span
                key={label}
                className="text-center text-xs font-medium text-on-surface-variant"
              >
                {label}
              </span>
            ))}
          </div>
        ) : null}

        <div
          key={`${view}-${title}`}
          role="group"
          aria-label={title}
          data-slide={slide ?? undefined}
          onKeyDown={handleGridKeyDown}
          className={cn(
            "picker-page grid",
            view === "days" ? "grid-cols-7 gap-y-1" : "grid-cols-3 gap-2",
          )}
        >
          {cells.map((cell, index) => (
            <PickerCellButton
              key={view === "days" ? cell.key : cell.ariaLabel}
              cell={cell}
              view={view}
              weekColumn={mode === "week" && view === "days" ? index % 7 : null}
              onPick={() => pick(cell)}
            />
          ))}
        </div>

        <Button
          type="button"
          variant="ghost"
          className="h-11 w-full text-sm text-primary"
          onClick={() => commit(todayKey)}
        >
          {labels.current}
        </Button>
      </div>
    </div>,
    document.body,
  );
}

function PickerCellButton({
  cell,
  view,
  weekColumn,
  onPick,
}: {
  cell: PickerCell;
  view: PickerView;
  /** Set when whole weeks are picked, so a week reads as one bar. */
  weekColumn: number | null;
  onPick: () => void;
}) {
  const { isSelected, isCurrent, disabled } = cell;
  return (
    <button
      type="button"
      disabled={disabled}
      tabIndex={cell.isCursor ? 0 : -1}
      data-cursor={cell.isCursor || undefined}
      aria-label={cell.ariaLabel}
      aria-pressed={isSelected}
      aria-current={isCurrent ? "date" : undefined}
      onClick={onPick}
      className={cn(
        "flex min-w-0 flex-col items-center justify-center leading-none whitespace-nowrap transition-colors",
        view === "days" ? "h-12 gap-0.5" : "h-14 gap-1",
        weekColumn === null && "rounded-xl",
        weekColumn === 0 && "rounded-l-xl",
        weekColumn === 6 && "rounded-r-xl",
        isSelected
          ? "bg-primary text-on-primary"
          : "text-on-surface enabled:hover:bg-surface-container-high",
        !isSelected && cell.isOutside && "text-on-surface-variant",
        !isSelected && isCurrent && "text-primary ring-2 ring-primary/40 ring-inset",
        disabled && "opacity-40",
      )}
    >
      <span className={cn("text-base", (isSelected || isCurrent) && "font-bold")}>
        {cell.label}
      </span>
      {cell.subLabel ? (
        <span
          className={cn(
            "text-xs",
            isSelected ? "text-on-primary/85" : "text-on-surface-variant",
          )}
        >
          {cell.subLabel}
        </span>
      ) : null}
    </button>
  );
}
