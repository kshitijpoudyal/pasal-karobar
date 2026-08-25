"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchStaffStats } from "@/actions/fetch-staff-stats";
import {
  createStaffMember,
  listStaffMembers,
  removeStaffMember,
  type CreateStaffMemberInput,
  type StaffMemberView,
} from "@/actions/staff-members";
import type { CalendarSystem } from "@/constants/calendar-system";
import { queryKeys, staffQueryKeys } from "@/constants/query-keys";
import { isSupabaseConfigured } from "@/utils/env";
import type { ActivityTimeframe } from "@/utils/date-ranges";

export function useStaffMembersQuery(
  businessId: string,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.staff.list(businessId),
    queryFn: () => listStaffMembers(businessId),
    enabled: isSupabaseConfigured() && Boolean(businessId) && enabled,
  });
}

export function useStaffStatsQuery(
  businessId: string,
  timeframe: ActivityTimeframe,
  {
    timeZone,
    calendarSystem,
    calendarReady = true,
    enabled = true,
  }: {
    timeZone: string;
    calendarSystem: CalendarSystem;
    calendarReady?: boolean;
    enabled?: boolean;
  },
) {
  return useQuery({
    queryKey: staffQueryKeys.stats(businessId, timeframe, calendarSystem),
    queryFn: () =>
      fetchStaffStats(businessId, { timeframe, timeZone, calendarSystem }),
    enabled:
      isSupabaseConfigured() &&
      Boolean(businessId) &&
      calendarReady &&
      enabled,
  });
}

export function useCreateStaffMemberMutation(businessId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: Omit<CreateStaffMemberInput, "businessId">) => {
      const result = await createStaffMember({ ...input, businessId });
      if (!result.ok) throw new Error(result.error);
      return result.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.staff.list(businessId),
      });
    },
  });
}

export function useRemoveStaffMemberMutation(businessId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (memberId: string) => {
      const result = await removeStaffMember(businessId, memberId);
      if (!result.ok) throw new Error(result.error);
    },
    onMutate: async (memberId) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.staff.list(businessId) });
      const previous = queryClient.getQueryData<StaffMemberView[]>(
        queryKeys.staff.list(businessId),
      );
      queryClient.setQueryData<StaffMemberView[]>(
        queryKeys.staff.list(businessId),
        (current) => current?.filter((row) => row.id !== memberId) ?? [],
      );
      return { previous };
    },
    onError: (_error, _memberId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.staff.list(businessId), context.previous);
      }
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.staff.list(businessId),
      });
    },
  });
}
