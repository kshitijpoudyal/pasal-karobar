"use client";

import { useId, useState } from "react";
import { TabletSmartphone } from "lucide-react";

import { runConfirmedAction, useConfirmDrawer } from "@/components/confirm-drawer";
import { QueryState } from "@/components/layout/query-state";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { FIELD_LABEL } from "@/components/ui/field";
import {
  useCreateKioskDeviceMutation,
  useDeleteKioskDeviceMutation,
  useKioskDevicesQuery,
} from "@/hooks/queries/use-kiosk-queries";
import { useBusinessTimeZone } from "@/hooks/use-business-timezone";
import { isKioskNotInstalledError } from "@/repository/errors";
import type { KioskDevice } from "@/types/database";
import { formatTimeInBusinessZone } from "@/utils/business-datetime";

const ONLINE_WITHIN_MS = 5 * 60 * 1000;

function deviceStatus(device: KioskDevice): string {
  if (!device.paired_at) {
    const isOpen = Date.parse(device.pairing_expires_at ?? "") > Date.now();
    return isOpen ? "Waiting for its code" : "Code expired";
  }
  const lastSeen = Date.parse(device.last_seen_at ?? device.paired_at);
  return Date.now() - lastSeen < ONLINE_WITHIN_MS ? "Connected" : "Not open right now";
}

/** Owner only: connect or disconnect the tablets customers use. */
export function KioskSection() {
  const nameId = useId();
  const timeZone = useBusinessTimeZone();
  const { confirm } = useConfirmDrawer();
  const devicesQuery = useKioskDevicesQuery();
  const createMutation = useCreateKioskDeviceMutation();
  const deleteMutation = useDeleteKioskDeviceMutation();
  const [name, setName] = useState("");

  const devices = devicesQuery.data ?? [];
  const isNotInstalled = isKioskNotInstalledError(devicesQuery.error);
  const pairing = createMutation.data;
  // The code is used up once its tablet connects.
  const showCode =
    pairing && devices.some((device) => device.id === pairing.id && !device.paired_at);

  function handleDisconnect(device: KioskDevice) {
    void runConfirmedAction(
      confirm,
      {
        title: `Disconnect ${device.name}?`,
        description: "The tablet stops working as a kiosk. Past visits are kept.",
        confirmLabel: "Disconnect",
        cancelLabel: "Keep",
        tone: "destructive",
      },
      async () => {
        await deleteMutation.mutateAsync(device.id);
        toast({ title: "Kiosk disconnected", description: `${device.name} is off.` });
      },
    );
  }

  return (
    <section className="squircle space-y-6 bg-surface-container-low p-5">
      <div className="flex items-start gap-4">
        <span className="squircle flex size-12 shrink-0 items-center justify-center bg-primary-container text-on-primary-container">
          <TabletSmartphone className="size-6" strokeWidth={1.75} aria-hidden />
        </span>
        <div>
          <h3 className="font-headline text-xl font-semibold text-on-surface">Kiosk</h3>
          <p className="mt-1 text-sm text-on-surface-variant">
            A tablet where customers check in and tell you they are ready to pay. It
            can’t open your books.
          </p>
        </div>
      </div>

      {isNotInstalled ? (
        <p className="text-sm text-on-surface-variant">
          Not available yet. The database needs the kiosk update first
          (supabase/migrations/20270102120000_kiosk.sql).
        </p>
      ) : (
        <QueryState
          isLoading={devicesQuery.isLoading}
          error={devicesQuery.error}
          onRetry={() => void devicesQuery.refetch()}
        >
          {devices.length > 0 ? (
            <ul className="space-y-3">
              {devices.map((device) => (
                <li
                  key={device.id}
                  className="flex items-center justify-between gap-4 rounded-xl bg-surface-container-lowest px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{device.name}</p>
                    <p className="text-sm text-on-surface-variant">
                      {deviceStatus(device)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="cta"
                    onClick={() => handleDisconnect(device)}
                  >
                    {device.paired_at ? "Disconnect" : "Remove"}
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}

          {showCode ? (
            <div className="rounded-xl bg-surface-container-lowest p-5" role="status">
              <p className="text-sm text-on-surface-variant">
                On the tablet, open{" "}
                <span className="font-semibold text-on-surface">
                  {window.location.host}/kiosk
                </span>{" "}
                and enter this code. It works once, until{" "}
                {formatTimeInBusinessZone(pairing.expires_at, timeZone)}.
              </p>
              <p className="mt-3 text-3xl font-bold tracking-widest text-primary">
                {pairing.code.slice(0, 4)}-{pairing.code.slice(4)}
              </p>
            </div>
          ) : (
            <form
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
              onSubmit={(event) => {
                event.preventDefault();
                createMutation.mutate(name.trim(), { onSuccess: () => setName("") });
              }}
            >
              <div className="flex-1 space-y-2">
                <label htmlFor={nameId} className={FIELD_LABEL}>
                  Tablet name
                </label>
                <input
                  id={nameId}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={60}
                  placeholder="Front desk"
                  autoComplete="off"
                  className="h-12 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 text-base outline-none focus-visible:ring-3 focus-visible:ring-primary-container"
                />
              </div>
              <Button
                type="submit"
                size="cta"
                disabled={!name.trim() || createMutation.isPending}
              >
                Get a code
              </Button>
            </form>
          )}
          {createMutation.error ? (
            <p role="alert" className="text-sm text-error">
              {createMutation.error.message}
            </p>
          ) : null}
        </QueryState>
      )}
    </section>
  );
}
