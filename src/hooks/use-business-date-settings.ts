"use client";

import {
  resolveCalendarSystem,
  type CalendarSystem,
} from "@/constants/calendar-system";
import { useActiveBusiness } from "@/providers/business-provider";
import { resolveBusinessTimeZone } from "@/utils/business-datetime";

export function useBusinessDateSettings(): {
  timeZone: string;
  calendarSystem: CalendarSystem;
  /** Always true: calendar data ships with the app. Kept for existing callers. */
  calendarReady: boolean;
} {
  const { business } = useActiveBusiness();
  return {
    timeZone: resolveBusinessTimeZone(business?.timezone),
    calendarSystem: resolveCalendarSystem(business?.calendar_system),
    calendarReady: true,
  };
}
