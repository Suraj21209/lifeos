import { addDays, differenceInCalendarDays, format, parseISO, startOfWeek } from "date-fns";
import type { DayKey } from "@/types/domain";

export const DAY_FMT = "yyyy-MM-dd";

export const toDayKey = (d: Date): DayKey => format(d, DAY_FMT);
export const todayKey = (): DayKey => toDayKey(new Date());
export const parseDay = (k: DayKey): Date => parseISO(k);
export const shiftDay = (k: DayKey, n: number): DayKey => toDayKey(addDays(parseDay(k), n));
export const daysBetween = (a: DayKey, b: DayKey): number => differenceInCalendarDays(parseDay(b), parseDay(a));

/** Week starts Monday (ISO). */
export const weekStart = (k: DayKey): DayKey => toDayKey(startOfWeek(parseDay(k), { weekStartsOn: 1 }));
export const weekDays = (k: DayKey): DayKey[] => Array.from({ length: 7 }, (_, i) => shiftDay(weekStart(k), i));
export const lastNDays = (n: number, end: DayKey = todayKey()): DayKey[] =>
  Array.from({ length: n }, (_, i) => shiftDay(end, i - n + 1));

export const weekdayOf = (k: DayKey): number => parseDay(k).getDay();
export const monthKey = (k: DayKey): string => k.slice(0, 7);

export function formatDay(k: DayKey, pattern = "d MMM"): string {
  return format(parseDay(k), pattern);
}

export function relativeDay(k: DayKey, today: DayKey = todayKey()): string {
  const diff = daysBetween(today, k);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff < 0) return `${-diff}d overdue`;
  if (diff < 7) return format(parseDay(k), "EEEE");
  return formatDay(k);
}

export function greetingFor(hour: number): string {
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** "HH:mm" → minutes since midnight. */
export const toMinutes = (hhmm: string): number => {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
export const fromMinutes = (mins: number): string => {
  const m = ((Math.round(mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
