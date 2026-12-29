import { describe, expect, it } from "vitest";
import type { Goal, Habit, HabitLog, Task } from "@/types/domain";
import { emptyDataset } from "@/lib/data/collections";
import { DEFAULT_WEIGHTS } from "@/lib/prefs";
import { buildGoalTree, goalLineage, goalProgress } from "./goals";
import { consistency, currentStreak, weakestWeekday } from "./habits";
import { isBlocked, nextOccurrence, todaysTasks, topPriorities } from "./tasks";
import { monthSummary } from "./finance";
import { dailyScore } from "./score";
import { buildBriefing } from "./briefing";

const base = { createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" };

const goal = (o: Partial<Goal> & Pick<Goal, "id">): Goal => ({
  ...base,
  title: o.id,
  description: "",
  horizon: "annual",
  area: "career",
  priority: "medium",
  status: "active",
  deadline: null,
  progress: 0,
  milestones: [],
  parentId: null,
  ...o,
});

const task = (o: Partial<Task> & Pick<Task, "id">): Task => ({
  ...base,
  title: o.id,
  notes: "",
  status: "todo",
  priority: "medium",
  area: "personal",
  dueDate: "2026-03-10",
  estimateMin: 30,
  goalId: null,
  dependsOn: [],
  recurrence: "none",
  completedAt: null,
  scheduledStart: null,
  ...o,
});

const habit = (o: Partial<Habit> = {}): Habit => ({
  ...base,
  id: "h1",
  name: "Read",
  area: "personal",
  routine: "anytime",
  schedule: [0, 1, 2, 3, 4, 5, 6],
  targetPerDay: 1,
  archived: false,
  goalId: null,
  ...o,
});
const log = (date: string, habitId = "h1"): HabitLog => ({ ...base, id: `${habitId}-${date}`, habitId, date, count: 1 });

describe("goals", () => {
  it("derives progress from milestones", () => {
    const g = goal({ id: "a", milestones: [{ id: "1", title: "x", done: true, dueDate: null }, { id: "2", title: "y", done: false, dueDate: null }] });
    expect(goalProgress(g)).toBe(50);
  });
  it("rolls progress up from children and ignores abandoned ones", () => {
    const parent = goal({ id: "p", progress: 90 });
    const goals = [parent, goal({ id: "c1", parentId: "p", progress: 40 }), goal({ id: "c2", parentId: "p", progress: 80 }), goal({ id: "c3", parentId: "p", status: "abandoned", progress: 0 })];
    expect(goalProgress(parent, goals)).toBe(60);
  });
  it("survives parent cycles", () => {
    const goals = [goal({ id: "a", parentId: "b" }), goal({ id: "b", parentId: "a" })];
    expect(() => goalProgress(goals[0]!, goals)).not.toThrow();
    expect(goalLineage("a", goals).map((g) => g.id)).toEqual(["a", "b"]);
  });
  it("treats goals with a missing parent as roots", () => {
    const tree = buildGoalTree([goal({ id: "orphan", parentId: "deleted" }), goal({ id: "root" }), goal({ id: "kid", parentId: "root" })]);
    expect(tree.map((n) => n.goal.id).sort()).toEqual(["orphan", "root"]);
    expect(tree.find((n) => n.goal.id === "root")!.children[0]!.goal.id).toBe("kid");
  });
});

describe("habits", () => {
  it("counts a streak and doesn't break it for today until the day ends", () => {
    const logs = ["2026-03-07", "2026-03-08", "2026-03-09"].map((d) => log(d));
    expect(currentStreak(habit(), logs, "2026-03-10")).toBe(3);
    expect(currentStreak(habit(), [...logs, log("2026-03-10")], "2026-03-10")).toBe(4);
  });
  it("skips unscheduled days", () => {
    // Mon/Wed/Fri habit; 2026-03-09 is a Monday.
    const h = habit({ schedule: [1, 3, 5] });
    const logs = [log("2026-03-04"), log("2026-03-06"), log("2026-03-09")];
    expect(currentStreak(h, logs, "2026-03-10")).toBe(3);
  });
  it("computes consistency over scheduled days only", () => {
    const logs = ["2026-03-01", "2026-03-02", "2026-03-03"].map((d) => log(d));
    expect(consistency(habit(), logs, 6, "2026-03-06")).toBe(50);
    expect(consistency(habit({ schedule: [] }), logs, 6, "2026-03-06")).toBeNull();
  });
  it("finds the most-missed weekday", () => {
    // done every day except Sundays over 4 weeks
    const days: HabitLog[] = [];
    for (let i = 1; i <= 28; i++) {
      const d = `2026-02-${String(i).padStart(2, "0")}`;
      if (new Date(`${d}T12:00:00`).getDay() !== 0) days.push(log(d));
    }
    expect(weakestWeekday(habit(), days, "2026-03-01", 28)?.weekday).toBe(0);
  });
});

describe("tasks", () => {
  const today = "2026-03-10";
  it("blocks a task while its dependency is open", () => {
    const a = task({ id: "a" });
    const b = task({ id: "b", dependsOn: ["a"] });
    expect(isBlocked(b, [a, b])).toBe(true);
    expect(isBlocked(b, [{ ...a, status: "done" }, b])).toBe(false);
  });
  it("puts overdue + urgent first and excludes blocked from priorities", () => {
    const tasks = [
      task({ id: "low", priority: "low" }),
      task({ id: "urgent", priority: "urgent" }),
      task({ id: "overdue-high", priority: "high", dueDate: "2026-03-01" }),
      task({ id: "blocked", priority: "urgent", dependsOn: ["low"] }),
      task({ id: "future", priority: "urgent", dueDate: "2026-03-20" }),
    ];
    expect(topPriorities(tasks, today, 3).map((t) => t.id)).toEqual(["urgent", "overdue-high", "low"]);
    expect(todaysTasks(tasks, today).map((t) => t.id)).not.toContain("future");
  });
  it("computes next occurrences", () => {
    expect(nextOccurrence(task({ id: "d", recurrence: "daily" }), "2026-03-10")).toBe("2026-03-11");
    expect(nextOccurrence(task({ id: "w", recurrence: "weekdays" }), "2026-03-13")).toBe("2026-03-16"); // Fri → Mon
    expect(nextOccurrence(task({ id: "m", recurrence: "monthly" }), "2026-01-15")).toBe("2026-02-15");
    expect(nextOccurrence(task({ id: "n" }), "2026-03-10")).toBeNull();
  });
});

describe("finance", () => {
  it("separates investing from spending in the savings rate", () => {
    const t = (kind: "income" | "expense", amount: number, category: string) => ({ ...base, id: category + amount, kind, amount, category, date: "2026-03-05", note: "", recurring: false });
    const s = monthSummary([t("income", 100000, "Salary"), t("expense", 30000, "Rent"), t("expense", 20000, "Investments")], "2026-03");
    expect(s.spending).toBe(30000);
    expect(s.invested).toBe(20000);
    expect(s.savingsRate).toBe(70);
    expect(monthSummary([], "2026-03").savingsRate).toBeNull();
  });
});

describe("daily score", () => {
  it("excludes signals with nothing to measure instead of scoring them zero", () => {
    const data = emptyDataset();
    data.tasks = [task({ id: "a", dueDate: "2026-03-10", status: "done", completedAt: "2026-03-10T08:00:00" }), task({ id: "b", dueDate: "2026-03-10" })];
    const s = dailyScore({ today: "2026-03-10", hour: 10, profile: null, data }, { ...DEFAULT_WEIGHTS, focus: 0, fitness: 0 }, 180);
    // tasks 50% is the only measurable weighted signal (no habits, no study target, focus/fitness weight 0)
    expect(s.score).toBe(50);
    expect(s.parts.find((p) => p.key === "learning")!.value).toBeNull();
  });
});

describe("briefing", () => {
  it("only states facts present in the data", () => {
    const data = emptyDataset();
    expect(buildBriefing({ today: "2026-03-10", hour: 9, profile: null, data })).toEqual([]);
    data.tasks = [task({ id: "late", title: "File taxes", dueDate: "2026-03-01", priority: "high" })];
    const b = buildBriefing({ today: "2026-03-10", hour: 9, profile: null, data });
    expect(b.some((x) => x.kind === "warning" && x.text.includes("File taxes"))).toBe(true);
    expect(b.some((x) => x.kind === "learning")).toBe(false); // no CFA target → no learning claim
  });
});
