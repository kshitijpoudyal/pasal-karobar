"use client";

import { useState } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { QueryState } from "@/components/layout/query-state";
import { runConfirmedAction, useConfirmDrawer } from "@/components/confirm-drawer";
import { toast } from "@/components/toast";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { RecordPaymentDialog } from "@/features/waiting/components/record-payment-dialog";
import {
  useKioskDevicesQuery,
  useKioskOpenVisitsQuery,
  useRemoveKioskVisitMutation,
} from "@/hooks/queries/use-kiosk-queries";
import { useBusinessPaymentMethodsQuery } from "@/hooks/queries/use-business-payment-method-queries";
import { useBusinessTimeZone } from "@/hooks/use-business-timezone";
import { useActiveBusiness } from "@/providers/business-provider";
import type { KioskVisitWithServices } from "@/types/database";
import { formatTimeInBusinessZone } from "@/utils/business-datetime";
import { formatNepalPhoneDisplay } from "@/utils/phone-np";

export function WaitingPage() {
  const { businessId } = useActiveBusiness();
  const timeZone = useBusinessTimeZone();
  const { confirm } = useConfirmDrawer();
  const devicesQuery = useKioskDevicesQuery();
  const visitsQuery = useKioskOpenVisitsQuery();
  const methodsQuery = useBusinessPaymentMethodsQuery(businessId);
  const removeMutation = useRemoveKioskVisitMutation();
  const [paying, setPaying] = useState<KioskVisitWithServices | null>(null);

  const visits = visitsQuery.data ?? [];
  const methodLabels = new Map(
    (methodsQuery.data ?? []).map((method) => [method.id, method.label]),
  );
  const groups = [
    {
      title: "Ready to pay",
      visits: visits.filter((v) => v.status === "READY_TO_PAY"),
    },
    { title: "Waiting", visits: visits.filter((v) => v.status === "WAITING") },
  ].filter((group) => group.visits.length > 0);

  function handleRemove(visit: KioskVisitWithServices) {
    void runConfirmedAction(
      confirm,
      {
        title: `Remove ${visit.customer_name}?`,
        description: "Use this if they left without a service. No income is recorded.",
        confirmLabel: "Remove",
        cancelLabel: "Keep",
        tone: "destructive",
      },
      async () => {
        await removeMutation.mutateAsync(visit.id);
        toast({
          title: "Removed",
          description: `${visit.customer_name} is off the list.`,
        });
      },
    );
  }

  return (
    <AppShell
      desktopHeaderTitle="Waiting"
      shellClassName="text-on-surface"
      mainClassName="overflow-y-auto"
    >
      <div className="space-y-8 px-5 pt-6 pb-8 lg:px-12 lg:pt-12 lg:pb-16">
        <section>
          <h2 className="font-headline text-[28px] leading-tight font-medium text-primary lg:hidden">
            Waiting
          </h2>
          <p className="mt-2 text-sm text-on-surface-variant lg:mt-0">
            Today’s kiosk customers. Record the payment here once you have the money.
          </p>
        </section>

        <QueryState
          isLoading={devicesQuery.isLoading || visitsQuery.isLoading}
          error={devicesQuery.error ?? visitsQuery.error}
          onRetry={() =>
            void Promise.all([devicesQuery.refetch(), visitsQuery.refetch()])
          }
        >
          {groups.length === 0 ? (
            <EmptyState
              title="No one is waiting"
              description="Customers appear here when they check in at the kiosk."
            />
          ) : (
            groups.map((group) => (
              <section key={group.title}>
                <h3 className="mb-3 text-lg font-semibold">
                  {group.title} ({group.visits.length})
                </h3>
                <ul className="grid gap-4 xl:grid-cols-2">
                  {group.visits.map((visit) => (
                    <li
                      key={visit.id}
                      className="squircle flex flex-col gap-4 bg-surface-container-low p-5"
                    >
                      <div className="flex items-start gap-4">
                        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-on-primary tabular-nums">
                          {visit.ticket_number}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-lg font-semibold break-words">
                            {visit.customer_name}
                          </p>
                          <p className="text-sm text-on-surface-variant">
                            {visit.services.map((s) => s.service_name).join(" + ")}
                          </p>
                          <p className="text-sm text-on-surface-variant">
                            {formatTimeInBusinessZone(visit.created_at, timeZone)}
                            {visit.phone_normalized
                              ? ` · ${formatNepalPhoneDisplay(visit.phone_normalized)}`
                              : ""}
                          </p>
                        </div>
                        <div className="text-right">
                          <Amount
                            value={visit.subtotal + visit.tip}
                            className="text-xl font-bold"
                          />
                          {visit.status === "READY_TO_PAY" ? (
                            <p className="text-sm text-on-surface-variant">
                              {methodLabels.get(visit.payment_method_id ?? "") ?? ""}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex justify-end gap-3">
                        <Button
                          type="button"
                          variant="secondary"
                          size="cta"
                          onClick={() => handleRemove(visit)}
                        >
                          Remove
                        </Button>
                        <Button
                          type="button"
                          variant={
                            visit.status === "READY_TO_PAY" ? "primary" : "secondary"
                          }
                          size="cta"
                          onClick={() => setPaying(visit)}
                        >
                          Record payment
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </QueryState>
      </div>
      {paying ? (
        <RecordPaymentDialog
          key={paying.id}
          visit={paying}
          onClose={() => setPaying(null)}
        />
      ) : null}
    </AppShell>
  );
}
