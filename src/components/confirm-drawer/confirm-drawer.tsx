"use client";

import { useId } from "react";

import { Button } from "@/components/ui/button";
import { useBackdropDismiss, useEscapeKey } from "@/hooks/use-modal-dismiss";
import { usePresence } from "@/hooks/use-presence";
import { useSheetDrag } from "@/hooks/use-sheet-drag";
import { cn } from "@/lib/utils";

export type ConfirmDrawerTone = "default" | "destructive";

export type ConfirmDrawerProps = {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmDrawerTone;
  isConfirming?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDrawer({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  isConfirming = false,
  onConfirm,
  onCancel,
}: ConfirmDrawerProps) {
  const titleId = useId();
  const descriptionId = useId();

  const dismiss = isConfirming ? undefined : onCancel;
  useEscapeKey(open, () => dismiss?.());
  const backdropDismiss = useBackdropDismiss(dismiss);
  const { isRendered, isClosing } = usePresence(open);
  const { sheetRef, handleProps } = useSheetDrag({
    open,
    onDismiss: onCancel,
    enabled: !isConfirming,
  });

  if (!isRendered) return null;

  return (
    <div
      className="modal-overlay fixed inset-0 z-[110] flex items-end justify-center lg:p-6"
      role="presentation"
      data-closing={isClosing}
      {...backdropDismiss}
    >
      <div
        ref={sheetRef}
        role="alertdialog"
        data-closing={isClosing}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          "flex w-full max-w-lg flex-col overflow-hidden border border-outline-variant/60 shadow-2xl",
          "sheet-panel rounded-t-[32px] bg-surface/95 backdrop-blur-xl lg:rounded-squircle lg:bg-surface-container-lowest",
          "pb-[max(1rem,env(safe-area-inset-bottom))]",
        )}
      >
        <div
          className="flex cursor-grab touch-none justify-center py-3"
          {...handleProps}
        >
          <div className="h-1.5 w-12 rounded-full bg-outline-variant/50" />
        </div>
        <div className="space-y-3 px-6 pt-2 pb-2">
          <h2
            id={titleId}
            className="font-headline text-xl font-semibold text-on-surface lg:text-2xl"
          >
            {title}
          </h2>
          {description ? (
            <p
              id={descriptionId}
              className="text-sm leading-relaxed text-on-surface-variant"
            >
              {description}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col-reverse gap-3 px-6 pt-6 pb-6 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            size="cta"
            className="w-full sm:w-auto"
            disabled={isConfirming}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={tone === "destructive" ? "destructive" : "primary"}
            size="cta"
            className={cn(
              "w-full sm:w-auto",
              tone === "destructive" && "font-semibold",
            )}
            disabled={isConfirming}
            onClick={onConfirm}
          >
            {isConfirming ? "Please wait…" : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
