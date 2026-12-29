import type { DayKey, Habit, HabitLog } from "@/types/domain";
import { lastNDays, shiftDay, weekdayOf } from "@/lib/dates";

export const isScheduled = (h: Habit, day: DayKey) => h.schedule.includes(weekdayOf(day));

export function doneOn(h: Habit, logs: HabitLog[], day: DayKey): boolean {
  const count = logs.filter((l) => l.habitId === h.id && l.date === day).reduce((s, l) => s + l.count, 0);
  return count >= h.targetPerDay;
}

/**
 * Current streak in scheduled days. Today counts if done; if today is
 * scheduled but not yet done the streak isn't broken until the day ends.
 */
export function currentStreak(h: Habit, logs: HabitLog[], today: DayKey): number {
  const mine = logs.filter((l) => l.habitId === h.id);
  let day = today;
  let streak = 0;
  if (isScheduled(h, day) && !doneOn(h, mine, day)) day = shiftDay(day, -1);
  for (let i = 0; i < 400; i++) {
    if (isScheduled(h, day)) {
      if (!doneOn(h, mine, day)) break;
      streak++;
    }
    day = shiftDay(day, -1);
  }
  return streak;
}

export function bestStreak(h: Habit, logs: HabitLog[], today: DayKey, window = 365): number {
  const mine = logs.filter((l) => l.habitId === h.id);
  let best = 0;
  let run = 0;
  for (const day of lastNDays(window, today)) {
    if (!isScheduled(h, day)) continue;
    if (doneOn(h, mine, day)) best = Math.max(best, ++run);
    else if (day !== today) run = 0;
  }
  return best;
}

/** Share of scheduled days completed in the window ending at `end`, 0-100, or null if none scheduled. */
export function consistency(h: Habit, logs: HabitLog[], days: number, end: DayKey): number | null {
  const scheduled = lastNDays(days, end).filter((d) => isScheduled(h, d));
  if (scheduled.length === 0) return null;
  const mine = logs.filter((l) => l.habitId === h.id);
  return Math.round((scheduled.filter((d) => doneOn(h, mine, d)).length / scheduled.length) * 100);
}

/** Which weekday a habit is missed most — the "missed habit analysis". */
export function weakestWeekday(h: Habit, logs: HabitLog[], end: DayKey, days = 56): { weekday: number; missRate: number } | null {
  const mine = logs.filter((l) => l.habitId === h.id);
  const stats = new Map<number, { s: number; m: number }>();
  for (const d of lastNDays(days, shiftDay(end, -1))) {
    if (!isScheduled(h, d)) continue;
    const wd = weekdayOf(d);
    const cur = stats.get(wd) ?? { s: 0, m: 0 };
    cur.s++;
    if (!doneOn(h, mine, d)) cur.m++;
    stats.set(wd, cur);
  }
  let worst: { weekday: number; missRate: number } | null = null;
  for (const [weekday, { s, m }] of stats) {
    const missRate = Math.round((m / s) * 100);
    if (s >= 2 && (!worst || missRate > worst.missRate)) worst = { weekday, missRate };
  }
  return worst && worst.missRate > 0 ? worst : null;
}
