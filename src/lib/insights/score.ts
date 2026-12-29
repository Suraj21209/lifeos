import type { ScoreWeights } from "@/lib/prefs";
import { doneOn, isScheduled } from "./habits";
import { isOverdue } from "./tasks";
import type { Snapshot } from "./snapshot";

export interface ScorePart {
  key: keyof ScoreWeights;
  label: string;
  /** 0-100, or null when there's nothing to measure today (excluded from the score). */
  value: number | null;
  detail: string;
  weight: number;
}

export interface DailyScore {
  score: number | null;
  parts: ScorePart[];
}

const pctOf = (n: number, d: number) => Math.round(Math.min(1, n / d) * 100);

export function dailyScore(s: Snapshot, weights: ScoreWeights, focusTargetMin: number): DailyScore {
  const { today, data, profile } = s;

  const relevant = data.tasks.filter(
    (t) => t.dueDate === today || isOverdue(t, today) || (t.status === "done" && t.completedAt?.slice(0, 10) === today),
  );
  const doneTasks = relevant.filter((t) => t.status === "done").length;

  const scheduled = data.habits.filter((h) => !h.archived && isScheduled(h, today));
  const doneHabits = scheduled.filter((h) => doneOn(h, data.habitLogs, today)).length;

  const focusMin = data.focusSessions.filter((f) => f.startedAt.slice(0, 10) === today).reduce((a, f) => a + f.minutes, 0);

  const studyMin = data.studySessions.filter((x) => x.date === today).reduce((a, x) => a + x.minutes, 0);
  const dailyStudyTarget = profile?.cfaWeeklyHours ? (profile.cfaWeeklyHours * 60) / 7 : null;

  const worked = data.workouts.filter((w) => w.date === today);
  const steps = data.bodyMetrics.find((m) => m.date === today)?.steps ?? null;

  const parts: ScorePart[] = [
    {
      key: "tasks",
      label: "Tasks",
      value: relevant.length ? pctOf(doneTasks, relevant.length) : null,
      detail: relevant.length ? `${doneTasks} of ${relevant.length} done` : "Nothing due today",
      weight: weights.tasks,
    },
    {
      key: "habits",
      label: "Habits",
      value: scheduled.length ? pctOf(doneHabits, scheduled.length) : null,
      detail: scheduled.length ? `${doneHabits} of ${scheduled.length} checked in` : "No habits scheduled",
      weight: weights.habits,
    },
    {
      key: "focus",
      label: "Focus",
      value: focusTargetMin > 0 ? pctOf(focusMin, focusTargetMin) : null,
      detail: `${focusMin} of ${focusTargetMin} min`,
      weight: weights.focus,
    },
    {
      key: "learning",
      label: "Learning",
      value: dailyStudyTarget ? pctOf(studyMin, dailyStudyTarget) : null,
      detail: dailyStudyTarget ? `${studyMin} of ${Math.round(dailyStudyTarget)} min` : "Set a weekly study target",
      weight: weights.learning,
    },
    {
      key: "fitness",
      label: "Fitness",
      value: worked.length ? 100 : steps != null ? pctOf(steps, 8000) : 0,
      detail: worked.length ? worked.map((w) => w.title).join(", ") : steps != null ? `${steps.toLocaleString("en-IN")} steps` : "Nothing logged yet",
      weight: weights.fitness,
    },
  ];

  const counted = parts.filter((p) => p.value !== null && p.weight > 0);
  const totalW = counted.reduce((a, p) => a + p.weight, 0);
  const score = totalW > 0 ? Math.round(counted.reduce((a, p) => a + (p.value as number) * p.weight, 0) / totalW) : null;
  return { score, parts };
}
