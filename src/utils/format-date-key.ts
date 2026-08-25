import { format, parseISO } from "date-fns";

import type { CalendarSystem } from "@/constants/calendar-system";
import { formatBsDayLong, formatBsDayShort } from "@/utils/nepali-calendar";

export function formatDateKeyForDisplay(
  dateKey: string,
  calendarSystem: CalendarSystem = "AD",
  style: "long" | "short" = "long",
): string {
  if (calendarSystem === "BS") {
    if (style === "long") {
      return formatBsDayLong(dateKey) ?? dateKey;
    }
    return formatBsDayShort(dateKey) ?? dateKey;
  }

  const labelDate = parseISO(`${dateKey}T12:00:00`);
  if (style === "long") {
    return format(labelDate, "EEEE, MMM d, yyyy");
  }
  return format(labelDate, "d MMM yyyy");
}
