import { useCreate, useList, useRemove } from "@/lib/data/hooks";
import type { DayKey, Habit } from "@/types/domain";

/** Check-in toggle: adds a log, or clears that day's logs once the target is met. */
export function useHabitToggle() {
  const logs = useList("habitLogs");
  const create = useCreate("habitLogs");
  const remove = useRemove("habitLogs");

  return async (habit: Habit, date: DayKey) => {
    const mine = logs.filter((l) => l.habitId === habit.id && l.date === date);
    const count = mine.reduce((s, l) => s + l.count, 0);
    if (count >= habit.targetPerDay) {
      for (const l of mine) await remove.mutateAsync(l.id);
    } else {
      await create.mutateAsync({ habitId: habit.id, date, count: 1 });
    }
  };
}
