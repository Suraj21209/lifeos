import type { Goal, GoalHorizon, Task } from "@/types/domain";

export const HORIZON_LABEL: Record<GoalHorizon, string> = {
  lifetime: "Lifetime",
  "five-year": "5-year",
  annual: "Annual",
  quarterly: "Quarterly",
  monthly: "Monthly",
  weekly: "Weekly",
  daily: "Daily",
};

/**
 * Progress for one goal, 0-100. Priority: completed → 100; milestones → share done;
 * child goals → mean of children; otherwise the manual value.
 */
export function goalProgress(goal: Goal, all: Goal[] = [], seen = new Set<string>()): number {
  if (goal.status === "completed") return 100;
  if (goal.milestones.length > 0) {
    return Math.round((goal.milestones.filter((m) => m.done).length / goal.milestones.length) * 100);
  }
  if (seen.has(goal.id)) return goal.progress;
  seen.add(goal.id);
  const children = all.filter((g) => g.parentId === goal.id && g.status !== "abandoned");
  if (children.length > 0) {
    return Math.round(children.reduce((s, c) => s + goalProgress(c, all, seen), 0) / children.length);
  }
  return Math.max(0, Math.min(100, goal.progress));
}

export interface GoalNode {
  goal: Goal;
  children: GoalNode[];
  depth: number;
}

export function buildGoalTree(goals: Goal[]): GoalNode[] {
  const ids = new Set(goals.map((g) => g.id));
  const build = (parentId: string | null, depth: number, path: Set<string>): GoalNode[] =>
    goals
      .filter((g) => (parentId === null ? g.parentId === null || !ids.has(g.parentId) : g.parentId === parentId))
      .filter((g) => !path.has(g.id))
      .map((g) => ({ goal: g, depth, children: build(g.id, depth + 1, new Set([...path, g.id])) }));
  return build(null, 0, new Set());
}

/** Goals with no linked open tasks and no update in `days` — the "neglected" signal. */
export function neglectedGoals(goals: Goal[], tasks: Task[], days = 14, now = Date.now()): Goal[] {
  return goals.filter((g) => {
    if (g.status !== "active" || g.horizon === "lifetime") return false;
    const hasOpen = tasks.some((t) => t.goalId === g.id && t.status !== "done");
    const recentDone = tasks.some(
      (t) => t.goalId === g.id && t.completedAt && now - Date.parse(t.completedAt) < days * 864e5,
    );
    const stale = now - Date.parse(g.updatedAt) > days * 864e5;
    return !hasOpen && !recentDone && stale;
  });
}

/** Ancestors from immediate parent up to the root — "this task serves…". */
export function goalLineage(goalId: string | null, goals: Goal[]): Goal[] {
  const out: Goal[] = [];
  const seen = new Set<string>();
  let cur = goals.find((g) => g.id === goalId);
  while (cur && !seen.has(cur.id)) {
    out.push(cur);
    seen.add(cur.id);
    cur = goals.find((g) => g.id === cur!.parentId);
  }
  return out;
}
