"use client";

import { useId, useState } from "react";

import {
  PaymentMethodPicker,
  businessPaymentRowsToPickerOptions,
} from "@/components/payment-method-picker";
import { toast } from "@/components/toast";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { FIELD_LABEL } from "@/components/ui/field";
import { useBusinessPaymentMethodsQuery } from "@/hooks/queries/use-business-payment-method-queries";
import { useRecordKioskPaymentMutation } from "@/hooks/queries/use-kiosk-queries";
import { useBackdropDismiss, useEscapeKey } from "@/hooks/use-modal-dismiss";
import { useActiveBusiness } from "@/providers/business-provider";
import type { KioskVisitWithServices } from "@/types/database";
import { parseNprAmount } from "@/utils/money";

const FIELD_INPUT =
  "h-14 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 text-lg tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-primary-container";

type RecordPaymentDialogProps = {
  visit: KioskVisitWithServices;
  onClose: () => void;
};

/** Staff check the amount and method against the money in hand, then save the income. */
export function RecordPaymentDialog({ visit, onClose }: RecordPaymentDialogProps) {
  const { businessId } = useActiveBusiness();
  const titleId = useId();
  const amountId = useId();
  const tipId = useId();
  const methodsQuery = useBusinessPaymentMethodsQuery(businessId);
  const recordMutation = useRecordKioskPaymentMutation();
  const [amount, setAmount] = useState(String(visit.subtotal));
  const [tip, setTip] = useState(visit.tip > 0 ? String(visit.tip) : "");
  const [methodId, setMethodId] = useState(visit.payment_method_id);

  const close = () => {
    if (!recordMutation.isPending) onClose();
  };
  useEscapeKey(true, close);
  const backdropDismiss = useBackdropDismiss(close);

  const options = businessPaymentRowsToPickerOptions(
    (methodsQuery.data ?? []).filter((method) => method.is_active),
  );
  // The picker highlights the first method when none is chosen, so save that one.
  const chosenMethodId =
    options.find((option) => option.id === methodId)?.id ?? options[0]?.id ?? "";
  const subtotal = parseNprAmount(amount);
  const tipAmount = parseNprAmount(tip);

  async function save() {
    await recordMutation.mutateAsync({
      visitId: visit.id,
      paymentMethodId: chosenMethodId,
      subtotal,
      tip: tipAmount,
    });
    toast({
      title: "Payment recorded",
      description: `${visit.customer_name}’s visit is now in Activity.`,
    });
    onClose();
  }

  return (
    <div
      className="modal-overlay fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="presentation"
      {...backdropDismiss}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="dialog-panel squircle flex max-h-full w-full max-w-lg flex-col gap-6 overflow-y-auto overscroll-contain bg-surface-container-lowest p-6"
        onSubmit={(event) => {
          event.preventDefault();
          // The mutation keeps its error, shown below.
          save().catch(() => undefined);
        }}
      >
        <div>
          <h2 id={titleId} className="text-2xl font-semibold break-words">
            {visit.customer_name}
          </h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            {visit.services.map((service) => service.service_name).join(" + ")}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label htmlFor={amountId} className={FIELD_LABEL}>
              Amount (रू)
            </label>
            <input
              id={amountId}
              inputMode="numeric"
              autoComplete="off"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              className={FIELD_INPUT}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor={tipId} className={FIELD_LABEL}>
              Tip (रू)
            </label>
            <input
              id={tipId}
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              value={tip}
              onChange={(event) => setTip(event.target.value)}
              className={FIELD_INPUT}
            />
          </div>
        </div>
        <PaymentMethodPicker
          options={options}
          valueId={chosenMethodId}
          onChange={(option) => setMethodId(option.id)}
          labelClassName={FIELD_LABEL}
        />
        <p className="flex items-baseline justify-between gap-4 text-lg">
          Total
          <Amount
            value={subtotal + tipAmount}
            tone="in"
            className="text-2xl font-bold"
          />
        </p>
        {recordMutation.error ? (
          <p role="alert" className="text-sm text-error">
            {recordMutation.error.message}
          </p>
        ) : null}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" size="cta" onClick={close}>
            Cancel
          </Button>
          <Button
            type="submit"
            size="cta"
            disabled={recordMutation.isPending || subtotal <= 0 || !chosenMethodId}
          >
            {recordMutation.isPending ? "Saving…" : "Money received"}
          </Button>
        </div>
      </form>
    </div>
  );
}
