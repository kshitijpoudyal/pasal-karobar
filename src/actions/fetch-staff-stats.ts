"use server";

import { unstable_noStore as noStore } from "next/cache";

import { listStaffMembers } from "@/actions/staff-members";
import type { CalendarSystem } from "@/constants/calendar-system";
import { getServerAppServices } from "@/services/server";
import type { StaffStatsResult } from "@/services/staff-stats.service";
import type { ActivityTimeframe } from "@/utils/date-ranges";
import { getActivityDateRange } from "@/utils/date-ranges";

export type FetchStaffStatsParams = {
  timeframe: ActivityTimeframe;
  timeZone: string;
  calendarSystem: CalendarSystem;
};

export async function fetchStaffStats(
  businessId: string,
  params: FetchStaffStatsParams,
): Promise<StaffStatsResult> {
  if (!businessId) {
    throw new Error("businessId is required");
  }

  noStore();

  const members = await listStaffMembers(businessId);
  const { from, to } = getActivityDateRange(
    params.timeframe,
    params.timeZone,
    new Date(),
    params.calendarSystem,
  );

  const services = await getServerAppServices();
  return services.staffStats.getStats(
    businessId,
    members.map((member) => member.userId),
    from,
    to,
  );
}
