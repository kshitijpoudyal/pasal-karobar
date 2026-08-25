"use client";

import { useEffect, useState } from "react";

import {
  resolveCalendarSystem,
  type CalendarSystem,
} from "@/constants/calendar-system";
import { useActiveBusiness } from "@/providers/business-provider";
import { resolveBusinessTimeZone } from "@/utils/business-datetime";
import { preloadNepaliCalendar } from "@/utils/nepali-calendar";

export function useBusinessDateSettings(): {
  timeZone: string;
  calendarSystem: CalendarSystem;
  calendarReady: boolean;
} {
  const { business } = useActiveBusiness();
  const timeZone = resolveBusinessTimeZone(business?.timezone);
  const calendarSystem = resolveCalendarSystem(business?.calendar_system);
  const [calendarReady, setCalendarReady] = useState(calendarSystem !== "BS");

  useEffect(() => {
    if (calendarSystem !== "BS") {
      setCalendarReady(true);
      return;
    }

    let cancelled = false;
    setCalendarReady(false);
    void preloadNepaliCalendar().then(() => {
      if (!cancelled) setCalendarReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [calendarSystem]);

  return { timeZone, calendarSystem, calendarReady };
}
