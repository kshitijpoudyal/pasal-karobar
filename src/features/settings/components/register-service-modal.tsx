"use client";

import { X } from "lucide-react";
import { useId } from "react";
import type { UseFormReturn } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { ServiceIconPicker } from "@/features/settings/components/service-icon-picker";
import type { RegisterServiceFormValues } from "@/features/settings/hooks/use-service-catalog-section";
import { useBackdropDismiss, useEscapeKey } from "@/hooks/use-modal-dismiss";
import { usePresence } from "@/hooks/use-presence";
import { cn } from "@/lib/utils";

const FIELD_LABEL =
  "block text-xs font-semibold tracking-wider text-on-surface-variant uppercase";

const FIELD_INPUT =
  "font-body w-full border-none bg-surface-container-low py-3 text-base text-on-surface transition-[background-color,box-shadow] placeholder:text-on-surface-variant/50 focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary focus:outline-none rounded-squircle-sm px-4";

type RegisterServiceModalProps = {
  open: boolean;
  onClose: () => void;
  form: UseFormReturn<RegisterServiceFormValues>;
  onSubmit: () => void;
  isSubmitting: boolean;
  title?: string;
  submitLabel?: string;
  submittingLabel?: string;
  showEntryPosition?: boolean;
  maxEntryPosition?: number;
};

export function RegisterServiceModal({
  open,
  onClose,
  form,
  onSubmit,
  isSubmitting,
  title = "Add Service",
  submitLabel = "Add service",
  submittingLabel = "Saving…",
  showEntryPosition = false,
  maxEntryPosition = 1,
}: RegisterServiceModalProps) {
  const titleId = useId();
  const fieldIdPrefix = useId();
  const nameFieldId = `${fieldIdPrefix}-service-name`;
  const priceFieldId = `${fieldIdPrefix}-service-price`;
  const positionFieldId = `${fieldIdPrefix}-service-position`;
  const {
    register,
    control,
    formState: { errors },
  } = form;

  useEscapeKey(open, onClose);
  const backdropDismiss = useBackdropDismiss(onClose);
  const { isRendered, isClosing } = usePresence(open);

  if (!isRendered) return null;

  return (
    <div
      className="modal-overlay fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="presentation"
      data-closing={isClosing}
      {...backdropDismiss}
    >
      <div
        role="dialog"
        aria-modal="true"
        data-closing={isClosing}
        aria-labelledby={titleId}
        className="dialog-panel flex max-h-full w-full max-w-lg flex-col overflow-y-auto overscroll-contain rounded-squircle bg-surface-container-lowest shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-surface-container-high px-8 pt-8 pb-6">
          <h2
            id={titleId}
            className="font-headline m-0 text-2xl font-semibold text-on-surface"
          >
            {title}
          </h2>
          <button
            type="button"
            className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X className="size-6" strokeWidth={2} aria-hidden />
          </button>
        </header>

        <form onSubmit={onSubmit}>
          <div className="space-y-8 p-8">
            <div className="space-y-2">
              <label className={FIELD_LABEL} htmlFor={nameFieldId}>
                Name
              </label>
              <input
                id={nameFieldId}
                type="text"
                placeholder="Enter service name"
                autoFocus
                className={FIELD_INPUT}
                {...register("name")}
              />
              {errors.name ? (
                <p className="text-xs text-error">{errors.name.message}</p>
              ) : null}
            </div>
            <ServiceIconPicker control={control} name="icon" />
            <div className="space-y-2">
              <label className={FIELD_LABEL} htmlFor={priceFieldId}>
                Default Price
              </label>
              <div className="relative">
                <span className="font-body pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-on-surface-variant">
                  Rs.
                </span>
                <input
                  id={priceFieldId}
                  type="number"
                  inputMode="decimal"
                  className={cn(FIELD_INPUT, "record-entry-amount-input pl-14")}
                  {...register("default_price", { valueAsNumber: true })}
                />
              </div>
              {errors.default_price ? (
                <p className="text-xs text-error">{errors.default_price.message}</p>
              ) : null}
            </div>
            {showEntryPosition ? (
              <div className="space-y-2">
                <label className={FIELD_LABEL} htmlFor={positionFieldId}>
                  Entry form position
                </label>
                <input
                  id={positionFieldId}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={maxEntryPosition}
                  className={FIELD_INPUT}
                  {...register("entry_position", { valueAsNumber: true })}
                />
                <p className="text-xs text-on-surface-variant">
                  1 shows first in the new entry form (max {maxEntryPosition}).
                </p>
                {errors.entry_position ? (
                  <p className="text-xs text-error">{errors.entry_position.message}</p>
                ) : null}
              </div>
            ) : null}
          </div>

          <footer className="flex flex-wrap justify-end gap-3 px-8 pb-8">
            <Button type="button" variant="secondary" size="cta" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="cta" disabled={isSubmitting}>
              {isSubmitting ? submittingLabel : submitLabel}
            </Button>
          </footer>
        </form>
      </div>
    </div>
  );
}
