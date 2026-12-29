import type { DayKey, Task } from "@/types/domain";
import { PRIORITY_RANK } from "./areas";

export const isOpen = (t: Task) => t.status !== "done";
export const isOverdue = (t: Task, today: DayKey) => isOpen(t) && !!t.dueDate && t.dueDate < today;
export const isDueToday = (t: Task, today: DayKey) => t.dueDate === today;

/** A task is blocked while any task it depends on is still open. */
export function isBlocked(t: Task, all: Task[]): boolean {
  return t.dependsOn.some((id) => {
    const dep = all.find((x) => x.id === id);
    return dep ? isOpen(dep) : false;
  });
}

export function byPriority(a: Task, b: Task): number {
  return (
    PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
    (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999") ||
    a.createdAt.localeCompare(b.createdAt)
  );
}

/** Today's agenda: overdue + due today, open first by priority, then done. */
export function todaysTasks(tasks: Task[], today: DayKey): Task[] {
  const relevant = tasks.filter(
    (t) => isDueToday(t, today) || isOverdue(t, today) || (t.status === "done" && t.completedAt?.slice(0, 10) === today),
  );
  return [...relevant.filter(isOpen).sort(byPriority), ...relevant.filter((t) => !isOpen(t))];
}

/** Top N actionable priorities — unblocked, open, overdue/today first, then soonest. */
export function topPriorities(tasks: Task[], today: DayKey, n = 3): Task[] {
  return tasks
    .filter((t) => isOpen(t) && !isBlocked(t, tasks) && t.dueDate !== null && t.dueDate <= today)
    .sort(byPriority)
    .slice(0, n);
}

/** Date of the next occurrence for a recurring task completed on `from`. */
export function nextOccurrence(t: Task, from: DayKey): DayKey | null {
  const d = new Date(`${from}T12:00:00`);
  switch (t.recurrence) {
    case "daily":
      d.setDate(d.getDate() + 1);
      break;
    case "weekdays":
      do d.setDate(d.getDate() + 1);
      while (d.getDay() === 0 || d.getDay() === 6);
      break;
    case "weekly":
      d.setDate(d.getDate() + 7);
      break;
    case "monthly":
      d.setMonth(d.getMonth() + 1);
      break;
    default:
      return null;
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
