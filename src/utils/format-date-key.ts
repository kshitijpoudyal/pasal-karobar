import type { CalendarSystem } from "@/constants/calendar-system";
import { formatAdDateKey } from "@/utils/calendar";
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

  if (style === "long") {
    return formatAdDateKey(dateKey, "EEEE, MMM d, yyyy");
  }
  return formatAdDateKey(dateKey, "d MMM yyyy");
}
