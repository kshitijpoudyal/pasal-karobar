import { BS_MONTH_LABELS } from "@/constants/calendar-system";
import { parseDateKey, startOfZonedDay } from "@/utils/business-datetime";

const BS_MONTH_KEYS = [
  "Baisakh",
  "Jestha",
  "Asar",
  "Shrawan",
  "Bhadra",
  "Aswin",
  "Kartik",
  "Mangsir",
  "Poush",
  "Magh",
  "Falgun",
  "Chaitra",
] as const;

type NepaliDateInstance = {
  getBS(): { year: number; month: number; date: number };
  getAD(): { year: number; month: number; date: number };
  getDay(): number;
  getYear(): number;
  format(formatString: string, language?: "en" | "np"): string;
  toJsDate(): Date;
};

type NepaliDateClass = {
  fromAD(date: Date): NepaliDateInstance;
  new (year: number, monthIndex: number, date: number): NepaliDateInstance;
};

type DateConfigMap = Record<
  string,
  Record<
    | "Baisakh"
    | "Jestha"
    | "Asar"
    | "Shrawan"
    | "Bhadra"
    | "Aswin"
    | "Kartik"
    | "Mangsir"
    | "Poush"
    | "Magh"
    | "Falgun"
    | "Chaitra",
    number
  >
>;

type NepaliModule = {
  NepaliDate: NepaliDateClass;
  dateConfigMap: DateConfigMap;
};

let nepaliModule: NepaliModule | null = null;
let loadPromise: Promise<NepaliModule> | null = null;

const adToBsCache = new Map<string, BsDateParts | null>();
const bsToAdCache = new Map<string, string | null>();

export type BsDateParts = {
  year: number;
  month: number;
  day: number;
};

export type BsDateKeyBounds = {
  fromKey: string;
  toKey: string;
};

function loadNepaliModule(): Promise<NepaliModule> {
  if (nepaliModule) return Promise.resolve(nepaliModule);
  if (!loadPromise) {
    loadPromise = import("nepali-date-converter").then((mod) => {
      nepaliModule = {
        NepaliDate: mod.default,
        dateConfigMap: mod.dateConfigMap,
      };
      return nepaliModule;
    });
  }
  return loadPromise;
}

/** Preload BS conversion library (call when calendar_system is BS). */
export function preloadNepaliCalendar(): Promise<void> {
  return loadNepaliModule().then(() => undefined);
}

export function isNepaliCalendarReady(): boolean {
  return getNepaliModuleSync() !== null;
}

function getNepaliModuleSync(): NepaliModule | null {
  return nepaliModule;
}

function adPartsFromDateKey(dateKey: string): {
  year: number;
  month: number;
  day: number;
} {
  return parseDateKey(dateKey);
}

function adDateKeyFromParts(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function toBsMonthIndex(monthOneIndexed: number): number {
  return monthOneIndexed - 1;
}

function toBsMonthOneIndexed(monthIndex: number): number {
  return monthIndex + 1;
}

function bsCacheKey(year: number, monthOneIndexed: number, day: number): string {
  return `${year}-${monthOneIndexed}-${day}`;
}

function safeNepaliDateFromAd(dateKey: string): NepaliDateInstance | null {
  const mod = getNepaliModuleSync();
  if (!mod) return null;
  try {
    const { year, month, day } = adPartsFromDateKey(dateKey);
    return mod.NepaliDate.fromAD(new Date(Date.UTC(year, month - 1, day, 12)));
  } catch {
    if (process.env.NODE_ENV === "development") {
      console.warn("[nepali-calendar] unsupported AD dateKey", dateKey);
    }
    return null;
  }
}

function safeNepaliDateFromBs(
  year: number,
  monthOneIndexed: number,
  day: number,
): NepaliDateInstance | null {
  const mod = getNepaliModuleSync();
  if (!mod) return null;
  try {
    return new mod.NepaliDate(year, toBsMonthIndex(monthOneIndexed), day);
  } catch {
    if (process.env.NODE_ENV === "development") {
      console.warn("[nepali-calendar] unsupported BS date", {
        year,
        monthOneIndexed,
        day,
      });
    }
    return null;
  }
}

export function daysBetweenDateKeys(fromKey: string, toKey: string): number {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);
  const fromUtc = Date.UTC(from.year, from.month - 1, from.day);
  const toUtc = Date.UTC(to.year, to.month - 1, to.day);
  return Math.round((toUtc - fromUtc) / (24 * 60 * 60 * 1000));
}

export function adDateKeyToBs(dateKey: string): BsDateParts | null {
  if (adToBsCache.has(dateKey)) {
    return adToBsCache.get(dateKey) ?? null;
  }
  const nd = safeNepaliDateFromAd(dateKey);
  if (!nd) {
    adToBsCache.set(dateKey, null);
    return null;
  }
  const bs = nd.getBS();
  const result: BsDateParts = {
    year: bs.year,
    month: toBsMonthOneIndexed(bs.month),
    day: bs.date,
  };
  adToBsCache.set(dateKey, result);
  return result;
}

export function bsToAdDateKey(
  year: number,
  monthOneIndexed: number,
  day: number,
): string | null {
  const cacheKey = bsCacheKey(year, monthOneIndexed, day);
  if (bsToAdCache.has(cacheKey)) {
    return bsToAdCache.get(cacheKey) ?? null;
  }
  const nd = safeNepaliDateFromBs(year, monthOneIndexed, day);
  if (!nd) {
    bsToAdCache.set(cacheKey, null);
    return null;
  }
  const ad = nd.getAD();
  const result = adDateKeyFromParts(ad.year, ad.month + 1, ad.date);
  bsToAdCache.set(cacheKey, result);
  return result;
}

export function daysInBsMonth(bsYear: number, monthOneIndexed: number): number {
  const mod = getNepaliModuleSync();
  const yearConfig = mod?.dateConfigMap[String(bsYear)];
  if (!yearConfig) {
    const nd = safeNepaliDateFromBs(bsYear, monthOneIndexed, 1);
    if (!nd) return 30;
    const next = safeNepaliDateFromBs(
      monthOneIndexed === 12 ? bsYear + 1 : bsYear,
      monthOneIndexed === 12 ? 1 : monthOneIndexed + 1,
      1,
    );
    if (!next) return 30;
    const start = nd.toJsDate().getTime();
    const end = next.toJsDate().getTime();
    return Math.max(1, Math.round((end - start) / (24 * 60 * 60 * 1000)));
  }
  const key = BS_MONTH_KEYS[toBsMonthIndex(monthOneIndexed)];
  if (!key) return 30;
  return yearConfig[key];
}

export function bsMonthBounds(
  bsYear: number,
  monthOneIndexed: number,
): BsDateKeyBounds | null {
  const fromKey = bsToAdDateKey(bsYear, monthOneIndexed, 1);
  const lastDay = daysInBsMonth(bsYear, monthOneIndexed);
  const toKey = bsToAdDateKey(bsYear, monthOneIndexed, lastDay);
  if (!fromKey || !toKey) return null;
  return { fromKey, toKey };
}

export function bsYearBounds(bsYear: number): BsDateKeyBounds | null {
  const fromKey = bsToAdDateKey(bsYear, 1, 1);
  const lastDay = daysInBsMonth(bsYear, 12);
  const toKey = bsToAdDateKey(bsYear, 12, lastDay);
  if (!fromKey || !toKey) return null;
  return { fromKey, toKey };
}

export function bsMonthLabel(monthOneIndexed: number): string {
  return BS_MONTH_LABELS[toBsMonthIndex(monthOneIndexed)] ?? "";
}

export function formatBsDayShort(dateKey: string): string | null {
  const nd = safeNepaliDateFromAd(dateKey);
  if (!nd) return null;
  const bs = nd.getBS();
  return `${bs.date} ${bsMonthLabel(toBsMonthOneIndexed(bs.month))}`;
}

export function formatBsDayLong(dateKey: string): string | null {
  const nd = safeNepaliDateFromAd(dateKey);
  if (!nd) return null;
  return nd.format("ddd, D MMMM YYYY");
}

export function formatBsMonthYear(dateKey: string): string | null {
  const nd = safeNepaliDateFromAd(dateKey);
  if (!nd) return null;
  return nd.format("MMMM YYYY");
}

export function formatBsYear(dateKey: string): string | null {
  const nd = safeNepaliDateFromAd(dateKey);
  if (!nd) return null;
  return String(nd.getYear());
}

export function formatBsWeekday(dateKey: string): string | null {
  const nd = safeNepaliDateFromAd(dateKey);
  if (!nd) return null;
  // Library bug: "dddd" renders "Sunday0" (name + getDay()). "ddd" is the full weekday.
  return nd.format("ddd");
}

export function formatBsWeekdayShort(dateKey: string): string | null {
  const weekday = formatBsWeekday(dateKey);
  if (!weekday) return null;
  return weekday.slice(0, 3);
}

export function formatBsMonthShort(monthOneIndexed: number): string {
  const label = bsMonthLabel(monthOneIndexed);
  return label.length <= 3 ? label : label.slice(0, 3);
}

export function adDateKeyToAnchorDate(dateKey: string, timeZone: string): Date {
  return startOfZonedDay(dateKey, timeZone);
}

export function bsDateToAnchorDate(
  bsYear: number,
  monthOneIndexed: number,
  day: number,
  timeZone: string,
): Date | null {
  const adKey = bsToAdDateKey(bsYear, monthOneIndexed, day);
  if (!adKey) return null;
  return startOfZonedDay(adKey, timeZone);
}

export function calendarCellsForBsMonth(
  bsYear: number,
  monthOneIndexed: number,
): { adDateKey: string; bsDay: number; weekdayIndex: number }[] {
  const days = daysInBsMonth(bsYear, monthOneIndexed);
  const cells: { adDateKey: string; bsDay: number; weekdayIndex: number }[] = [];

  for (let day = 1; day <= days; day += 1) {
    const nd = safeNepaliDateFromBs(bsYear, monthOneIndexed, day);
    if (!nd) continue;
    const ad = nd.getAD();
    const adKey = adDateKeyFromParts(ad.year, ad.month + 1, ad.date);
    adToBsCache.set(adKey, { year: bsYear, month: monthOneIndexed, day });
    bsToAdCache.set(bsCacheKey(bsYear, monthOneIndexed, day), adKey);
    cells.push({
      adDateKey: adKey,
      bsDay: day,
      weekdayIndex: nd.getDay(),
    });
  }

  if (cells.length === 0) return cells;

  const firstWeekday = cells[0]!.weekdayIndex;
  for (let pad = 0; pad < firstWeekday; pad += 1) {
    cells.unshift({
      adDateKey: "",
      bsDay: 0,
      weekdayIndex: pad,
    });
  }

  while (cells.length % 7 !== 0) {
    cells.push({
      adDateKey: "",
      bsDay: 0,
      weekdayIndex: cells.length % 7,
    });
  }

  return cells;
}

export function bsMonthOptions(): { value: number; label: string }[] {
  return BS_MONTH_LABELS.map((label, index) => ({
    value: index + 1,
    label,
  }));
}

export { BS_MONTH_LABELS, loadNepaliModule };
