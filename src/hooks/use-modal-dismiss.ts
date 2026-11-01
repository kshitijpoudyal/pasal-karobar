"use client";

import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";

type EscapeLayer = { current: () => void };

/** Open layers in mount order — only the topmost one reacts to Escape. */
const escapeLayers: EscapeLayer[] = [];

function handleWindowKeyDown(event: KeyboardEvent) {
  if (event.key !== "Escape" || event.defaultPrevented) return;
  escapeLayers[escapeLayers.length - 1]?.current();
}

/**
 * Calls `onEscape` when Escape is pressed while `active` and this is the most
 * recently opened layer, so a confirm drawer over a modal closes only itself.
 */
export function useEscapeKey(active: boolean, onEscape: () => void) {
  const layerRef = useRef<EscapeLayer>({ current: onEscape });
  layerRef.current.current = onEscape;

  useEffect(() => {
    if (!active) return;
    const layer = layerRef.current;
    escapeLayers.push(layer);
    if (escapeLayers.length === 1) {
      window.addEventListener("keydown", handleWindowKeyDown);
    }
    return () => {
      const index = escapeLayers.lastIndexOf(layer);
      if (index !== -1) escapeLayers.splice(index, 1);
      if (escapeLayers.length === 0) {
        window.removeEventListener("keydown", handleWindowKeyDown);
      }
    };
  }, [active]);
}

/**
 * Props for a modal backdrop: dismisses only when the press both started and
 * ended on the backdrop itself, so drag-selecting text out of an input doesn't
 * close the dialog.
 */
export function useBackdropDismiss(onDismiss?: () => void) {
  const pressedOnBackdrop = useRef(false);

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      pressedOnBackdrop.current = event.target === event.currentTarget;
    },
    onClick(event: MouseEvent<HTMLElement>) {
      const shouldDismiss =
        pressedOnBackdrop.current && event.target === event.currentTarget;
      pressedOnBackdrop.current = false;
      if (shouldDismiss) onDismiss?.();
    },
  };
}
