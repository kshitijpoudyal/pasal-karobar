"use client";

import { useEffect, useRef, type PointerEvent } from "react";

/** Matches Tailwind's `lg` breakpoint — sheets that become dialogs on desktop. */
export const BELOW_DESKTOP_QUERY = "(width < 64rem)";

/** Movement before a press on the handle counts as a drag (taps stay taps). */
const DRAG_THRESHOLD_PX = 10;
/** Only the last stretch of movement decides the release velocity. */
const VELOCITY_WINDOW_MS = 100;
/** Pulling back up faster than this always keeps the sheet open. */
const KEEP_OPEN_VELOCITY = -100;
/** Off-screen far enough to also hide the shadow and any bottom padding. */
const DISMISSED_TRANSLATE = "0 calc(100% + 4rem)";
const SNAP_BACK_TRANSITION = "translate 400ms cubic-bezier(0.23, 1, 0.32, 1)";
const INTERACTIVE_SELECTOR =
  "button, a, input, select, textarea, label, [role='combobox'], [role='button']";

type Sample = { y: number; t: number };

type DragState = {
  pointerId: number;
  startY: number;
  baseY: number;
  isDragging: boolean;
  samples: Sample[];
};

/** Where a flick would come to rest — Apple's scroll-deceleration projection. */
function projectMomentum(velocityPxPerS: number, decelerationRate = 0.998): number {
  return ((velocityPxPerS / 1000) * decelerationRate) / (1 - decelerationRate);
}

/** Progressive resistance past the open position instead of a hard stop. */
function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  return (overshoot * dimension * constant) / (dimension + constant * overshoot);
}

function releaseVelocity(samples: Sample[]): number {
  const last = samples[samples.length - 1];
  const first = samples.find(
    (sample) => last && last.t - sample.t <= VELOCITY_WINDOW_MS,
  );
  if (!first || !last || last.t === first.t) return 0;
  return ((last.y - first.y) / (last.t - first.t)) * 1000;
}

/** Distance the sheet currently sits below its resting (open) position. */
function currentOffset(sheet: HTMLElement): number {
  const container = sheet.parentElement;
  if (!container) return 0;
  const containerRect = container.getBoundingClientRect();
  const paddingBottom =
    Number.parseFloat(getComputedStyle(container).paddingBottom) || 0;
  const restingTop = containerRect.bottom - paddingBottom - sheet.offsetHeight;
  return sheet.getBoundingClientRect().top - restingTop;
}

type UseSheetDragOptions = {
  open: boolean;
  onDismiss: () => void;
  enabled?: boolean;
  /** Media query that must match for dragging (e.g. only while laid out as a bottom sheet). */
  activeQuery?: string;
};

/**
 * Drag-to-dismiss for a bottom sheet. Spread `handleProps` on the grab handle /
 * header and attach `sheetRef` to the sheet. The sheet tracks the finger 1:1,
 * can be grabbed mid-animation, and on release either continues off-screen at
 * the finger's velocity or settles back open.
 */
export function useSheetDrag<T extends HTMLElement = HTMLDivElement>({
  open,
  onDismiss,
  enabled = true,
  activeQuery,
}: UseSheetDragOptions) {
  const sheetRef = useRef<T>(null);
  const dragRef = useRef<DragState | null>(null);

  // Reopened mid-exit: drop the inline dismiss position so CSS brings it back.
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!open || !sheet) return;
    sheet.style.transition = "";
    sheet.style.translate = "";
  }, [open]);

  function settle(sheet: HTMLElement) {
    sheet.style.transition = SNAP_BACK_TRANSITION;
    sheet.style.translate = "0 0";
    function onSettled(event: TransitionEvent) {
      // Ignore transitions bubbling up from children (button hovers etc.).
      if (event.target !== sheet || event.propertyName !== "translate") return;
      sheet.removeEventListener("transitionend", onSettled);
      if (dragRef.current) return;
      sheet.style.transition = "";
      sheet.style.translate = "";
    }
    sheet.addEventListener("transitionend", onSettled);
  }

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    const sheet = sheetRef.current;
    if (!enabled || !sheet || !event.isPrimary || event.button !== 0) return;
    if ((event.target as Element).closest(INTERACTIVE_SELECTOR)) return;
    if (activeQuery && !window.matchMedia(activeQuery).matches) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      baseY: 0,
      isDragging: false,
      samples: [{ y: event.clientY, t: event.timeStamp }],
    };
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    const sheet = sheetRef.current;
    if (!drag || !sheet || event.pointerId !== drag.pointerId) return;

    if (!drag.isDragging) {
      if (Math.abs(event.clientY - drag.startY) < DRAG_THRESHOLD_PX) return;
      drag.isDragging = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      // Start from the on-screen position so grabbing mid-animation never jumps.
      drag.baseY = currentOffset(sheet);
      drag.startY = event.clientY;
      sheet.getAnimations().forEach((animation) => animation.cancel());
      sheet.style.transition = "none";
    }

    drag.samples.push({ y: event.clientY, t: event.timeStamp });
    if (drag.samples.length > 8) drag.samples.shift();

    const rawY = drag.baseY + event.clientY - drag.startY;
    const y = rawY < 0 ? -rubberband(-rawY, sheet.offsetHeight) : rawY;
    sheet.style.translate = `0 ${y}px`;
  }

  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    const sheet = sheetRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    dragRef.current = null;
    if (!drag.isDragging || !sheet) return;

    const velocity = releaseVelocity(drag.samples);
    const offset = currentOffset(sheet);
    const height = sheet.offsetHeight;
    const projected = offset + projectMomentum(velocity);

    if (velocity > KEEP_OPEN_VELOCITY && projected > height * 0.5) {
      // Hand the finger's velocity to the exit so there's no seam.
      const remaining = Math.max(height - offset, 0);
      const duration = Math.min(
        300,
        Math.max(160, (remaining / Math.max(velocity, 1)) * 1000),
      );
      sheet.style.transition = `translate ${duration}ms cubic-bezier(0.2, 0.8, 0.4, 1)`;
      sheet.style.translate = DISMISSED_TRANSLATE;
      onDismiss();
      return;
    }
    settle(sheet);
  }

  function onPointerCancel(event: PointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    dragRef.current = null;
    if (drag.isDragging && sheetRef.current) settle(sheetRef.current);
  }

  return {
    sheetRef,
    handleProps: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel },
  };
}
