"use client";

import { useEffect, useState } from "react";

/** Matches the exit transitions on `.modal-overlay`, `.sheet-panel` and `.dialog-panel`. */
export const MODAL_EXIT_MS = 240;

/**
 * Keeps a dialog mounted for its exit transition after `open` turns false.
 * Render while `isRendered`; set `data-closing={isClosing}` to play the exit.
 */
export function usePresence(open: boolean, exitMs: number = MODAL_EXIT_MS) {
  const [isMounted, setIsMounted] = useState(open);

  if (open && !isMounted) setIsMounted(true);

  useEffect(() => {
    if (open || !isMounted) return;
    const timeout = window.setTimeout(() => setIsMounted(false), exitMs);
    return () => window.clearTimeout(timeout);
  }, [open, isMounted, exitMs]);

  return { isRendered: open || isMounted, isClosing: !open && isMounted };
}
