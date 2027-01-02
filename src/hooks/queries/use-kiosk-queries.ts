"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/constants/query-keys";
import { scheduleAfterTransactionChange } from "@/hooks/queries/transaction-query-cache";
import { useBusinessTimeZone } from "@/hooks/use-business-timezone";
import { useActiveBusiness } from "@/providers/business-provider";
import { isKioskNotInstalledError } from "@/repository/errors";
import { getClientAppServices } from "@/services/client";
import type { RecordKioskPaymentInput } from "@/services/schemas";
import { businessTodayDateKey } from "@/utils/business-datetime";

const VISITS_REFRESH_MS = 10_000;
const PAIRING_REFRESH_MS = 5_000;

export function useKioskDevicesQuery() {
  const { businessId } = useActiveBusiness();
  return useQuery({
    queryKey: queryKeys.kiosk.devices(businessId),
    queryFn: () => getClientAppServices().kiosk.listDevices(businessId),
    enabled: Boolean(businessId),
    // A missing table won't appear by asking again.
    retry: (count, error) => !isKioskNotInstalledError(error) && count < 2,
    // While a code is waiting to be used, notice the tablet connecting.
    refetchInterval: ({ state }) =>
      state.data?.some((device) => !device.paired_at) ? PAIRING_REFRESH_MS : false,
  });
}

/** True once a tablet has been connected. Shops without one see no kiosk links. */
export function useHasKiosk(): boolean {
  const { data } = useKioskDevicesQuery();
  return data?.some((device) => device.paired_at) ?? false;
}

/** Today's customers who haven't paid, refreshed every few seconds. */
export function useKioskOpenVisitsQuery() {
  const { businessId } = useActiveBusiness();
  const hasKiosk = useHasKiosk();
  const dateKey = businessTodayDateKey(useBusinessTimeZone());
  return useQuery({
    queryKey: queryKeys.kiosk.openVisits(businessId, dateKey),
    queryFn: () => getClientAppServices().kiosk.listOpenVisits(businessId, dateKey),
    enabled: Boolean(businessId) && hasKiosk,
    refetchInterval: VISITS_REFRESH_MS,
  });
}

function useKioskMutation<Input, Output>(
  mutationFn: (input: Input) => Promise<Output>,
  onDone?: () => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: onDone,
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.kiosk.all }),
  });
}

export function useCreateKioskDeviceMutation() {
  const { businessId } = useActiveBusiness();
  return useKioskMutation((name: string) =>
    getClientAppServices().kiosk.createDevice(businessId, name),
  );
}

export function useDeleteKioskDeviceMutation() {
  return useKioskMutation((id: string) =>
    getClientAppServices().kiosk.deleteDevice(id),
  );
}

export function useRemoveKioskVisitMutation() {
  return useKioskMutation((id: string) => getClientAppServices().kiosk.removeVisit(id));
}

export function useRecordKioskPaymentMutation() {
  const queryClient = useQueryClient();
  return useKioskMutation(
    (input: RecordKioskPaymentInput) =>
      getClientAppServices().kiosk.recordPayment(input),
    () => scheduleAfterTransactionChange(queryClient),
  );
}
