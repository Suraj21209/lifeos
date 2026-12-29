import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import {
  ArrowRight,
  ArrowUpRight,
  Bed,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleCheck,
  Dumbbell,
  Flame,
  Footprints,
  Gauge,
  GitBranch,
  Lightbulb,
  ListTodo,
  Plus,
  Repeat,
  Sparkles,
  Target,
  TriangleAlert,
  Utensils,
  Wallet,
  Droplet,
  HeartPulse,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Progress } from "@/components/ui/controls";
import { EmptyState, Ring } from "@/components/ui/feedback";
import { ChartTable, ChartTooltip, Stat, axisProps, gridProps } from "@/components/charts/chart-kit";
import { openQuickAdd } from "@/components/layout/quick-add";
import { cn } from "@/lib/cn";
import { formatDay, lastNDays, parseDay, relativeDay, toDayKey, weekDays } from "@/lib/dates";
import { minutesLabel, money } from "@/lib/format";
import { AREA_META } from "@/lib/insights/areas";
import type { BriefingItem, BriefingKind } from "@/lib/insights/briefing";
import { budgetStatus, monthSummary } from "@/lib/insights/finance";
import { goalLineage, goalProgress, HORIZON_LABEL } from "@/lib/insights/goals";
import { currentStreak, doneOn, isScheduled } from "@/lib/insights/habits";
import type { DailyScore } from "@/lib/insights/score";
import type { Snapshot } from "@/lib/insights/snapshot";
import { isBlocked, isOverdue, todaysTasks, topPriorities } from "@/lib/insights/tasks";
import { useTaskActions } from "@/features/tasks/use-task-actions";
import { useHabitToggle } from "@/features/habits/use-habit-toggle";
import type { Task } from "@/types/domain";

/* ───────────────────────── Score ───────────────────────── */

export function ScoreCard({ score }: { score: DailyScore }) {
  const tone =
    score.score == null ? "var(--muted-foreground)" : score.score >= 70 ? "var(--status-good)" : score.score >= 40 ? "var(--primary)" : "var(--status-serious)";
  return (
    <Card className="flex flex-col">
      <CardHeader
        icon={<Gauge />}
        title="Productivity score"
        description="Today, from what you've logged"
        action={
          <Link to="/settings#score" className="text-[11px] text-muted-foreground hover:text-foreground">
            Weights
          </Link>
        }
      />
      <CardContent className="flex flex-1 items-center gap-5">
        <Ring value={score.score ?? 0} color={tone} size={104}>
          <div>
            <p className="text-3xl font-semibold tracking-tight">{score.score ?? "—"}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">of 100</p>
          </div>
        </Ring>
        <ul className="flex-1 space-y-2">
          {score.parts.map((p) => (
            <li key={p.key} title={p.detail}>
              <div className="mb-1 flex items-baseline justify-between text-[11px]">
                <span className="font-medium">{p.label}</span>
                <span className="text-subtle-foreground tabular">{p.value == null ? "n/a" : `${p.value}%`}</span>
              </div>
              <Progress value={p.value ?? 0} className={cn("h-1", p.value == null && "opacity-40")} />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

/* ───────────────────────── Priorities & tasks ───────────────────────── */

function TaskRow({ task, all, snapshot }: { task: Task; all: Task[]; snapshot: Snapshot }) {
  const { toggle } = useTaskActions();
  const blocked = isBlocked(task, all);
  const lineage = goalLineage(task.goalId, snapshot.data.goals);
  const done = task.status === "done";
  return (
    <li className="group flex items-start gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-muted/50">
      <Checkbox
        checked={done}
        onCheckedChange={() => void toggle(task)}
        aria-label={done ? `Mark "${task.title}" not done` : `Complete "${task.title}"`}
        className="mt-0.5"
        disabled={blocked && !done}
      />
      <div className="min-w-0 flex-1">
        <p className={cn("text-[13px] leading-snug", done && "text-muted-foreground line-through")}>{task.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span className="size-1.5 rounded-full" style={{ background: AREA_META[task.area].color }} />
            {AREA_META[task.area].label}
          </span>
          {task.estimateMin && <span>· {minutesLabel(task.estimateMin)}</span>}
          {task.dueDate && isOverdue(task, snapshot.today) && (
            <span className="inline-flex items-center gap-1 text-danger">
              <TriangleAlert className="size-3" /> {relativeDay(task.dueDate, snapshot.today)}
            </span>
          )}
          {blocked && !done && (
            <span className="inline-flex items-center gap-1">
              <GitBranch className="size-3" /> blocked
            </span>
          )}
          {lineage[0] && <span className="truncate">→ {lineage[0].title}</span>}
        </div>
      </div>
      {(task.priority === "high" || task.priority === "urgent") && !done && (
        <Badge variant={task.priority === "urgent" ? "critical" : "outline"} className="mt-0.5">
          {task.priority}
        </Badge>
      )}
    </li>
  );
}

export function PrioritiesCard({ snapshot }: { snapshot: Snapshot }) {
  const { tasks } = snapshot.data;
  const top = topPriorities(tasks, snapshot.today, 3);
  const topIds = new Set(top.map((t) => t.id));
  const rest = todaysTasks(tasks, snapshot.today).filter((t) => !topIds.has(t.id));
  const doneCount = todaysTasks(tasks, snapshot.today).filter((t) => t.status === "done").length;
  return (
    <Card>
      <CardHeader
        icon={<ListTodo />}
        title="Today's priorities"
        description={`${doneCount} done · ${top.length + rest.filter((t) => t.status !== "done").length} open`}
        action={
          <Button size="icon-sm" variant="ghost" aria-label="Add task" onClick={() => openQuickAdd("task")}>
            <Plus />
          </Button>
        }
      />
      <CardContent className="space-y-3">
        {top.length === 0 && rest.length === 0 ? (
          <EmptyState
            icon={<ListTodo />}
            title="Nothing due today"
            body="Add the one or two things that would make today a win."
            action={
              <Button size="sm" onClick={() => openQuickAdd("task")}>
                <Plus /> Add a task
              </Button>
            }
          />
        ) : (
          <>
            {top.length > 0 && (
              <ol className="space-y-0.5">
                {top.map((t) => (
                  <TaskRow key={t.id} task={t} all={tasks} snapshot={snapshot} />
                ))}
              </ol>
            )}
            {rest.length > 0 && (
              <div>
                <p className="mb-1 px-2 text-[10.5px] font-semibold uppercase tracking-wider text-subtle-foreground">Also today</p>
                <ul className="space-y-0.5">
                  {rest.slice(0, 5).map((t) => (
                    <TaskRow key={t.id} task={t} all={tasks} snapshot={snapshot} />
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
        <Link to="/tasks" className="flex items-center gap-1 px-2 text-xs text-muted-foreground hover:text-foreground">
          All tasks <ArrowRight className="size-3" />
        </Link>
      </CardContent>
    </Card>
  );
}

/* ───────────────────────── Briefing ───────────────────────── */

const BRIEF_ICON: Record<BriefingKind, LucideIcon> = {
  priority: Target,
  warning: TriangleAlert,
  habit: Repeat,
  learning: BookOpen,
  finance: Wallet,
  health: Bed,
  goal: Lightbulb,
  calendar: CalendarDays,
};

export function BriefingCard({ items }: { items: BriefingItem[] }) {
  return (
    <Card className="surface-glow">
      <CardHeader
        icon={<Sparkles />}
        title="Daily briefing"
        description="Facts from your stored data"
        action={<Badge variant="outline">Rule-based</Badge>}
      />
      <CardContent>
        {items.length === 0 ? (
          <EmptyState icon={<Sparkles />} title="Nothing to flag" body="As you add tasks, habits and goals, the briefing surfaces what needs attention." />
        ) : (
          <ul className="space-y-1">
            {items.map((it, i) => {
              const Icon = BRIEF_ICON[it.kind];
              return (
                <li key={i}>
                  <Link to={it.href} className="group flex gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-muted/50">
                    <Icon className={cn("mt-0.5 size-4 shrink-0", it.kind === "warning" ? "text-danger" : "text-muted-foreground")} />
                    <span className="text-[13px] leading-relaxed text-foreground/90">{it.text}</span>
                    <ArrowUpRight className="ml-auto mt-0.5 size-3.5 shrink-0 text-subtle-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 border-t border-border pt-3 text-[11px] text-subtle-foreground">
          The AI assistant is not connected yet, so this briefing uses deterministic rules only. Nothing in it is estimated.
        </p>
      </CardContent>
    </Card>
  );
}

/* ───────────────────────── Calendar ───────────────────────── */

export function CalendarCard({ snapshot }: { snapshot: Snapshot }) {
  const [cursor, setCursor] = useState(() => parseDay(snapshot.today));
  const [selected, setSelected] = useState(snapshot.today);
  const { tasks, lifeEvents } = snapshot.data;

  const days = useMemo(
    () => eachDayOfInterval({ start: startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 }) }),
    [cursor],
  );
  const marks = useMemo(() => {
    const m = new Map<string, { tasks: number; events: number }>();
    for (const t of tasks) if (t.dueDate && t.status !== "done") m.set(t.dueDate, { tasks: (m.get(t.dueDate)?.tasks ?? 0) + 1, events: m.get(t.dueDate)?.events ?? 0 });
    for (const e of lifeEvents) m.set(e.date, { tasks: m.get(e.date)?.tasks ?? 0, events: (m.get(e.date)?.events ?? 0) + 1 });
    return m;
  }, [tasks, lifeEvents]);

  const dayItems = [
    ...lifeEvents.filter((e) => e.date === selected).map((e) => ({ id: e.id, title: e.title, kind: "event" as const })),
    ...tasks.filter((t) => t.dueDate === selected && t.status !== "done").map((t) => ({ id: t.id, title: t.title, kind: "task" as const })),
  ];

  const shift = (n: number) => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));

  return (
    <Card>
      <CardHeader
        icon={<CalendarDays />}
        title={format(cursor, "MMMM yyyy")}
        description="Tasks and dates"
        action={
          <div className="flex">
            <Button size="icon-sm" variant="ghost" aria-label="Previous month" onClick={() => shift(-1)}>
              <ChevronLeft />
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label="Next month" onClick={() => shift(1)}>
              <ChevronRight />
            </Button>
          </div>
        }
      />
      <CardContent>
        <div className="grid grid-cols-7 gap-y-1 text-center text-[10px] font-medium uppercase text-subtle-foreground">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1" role="grid" aria-label="Month">
          {days.map((d) => {
            const k = toDayKey(d);
            const m = marks.get(k);
            const isToday = k === snapshot.today;
            const isSel = k === selected;
            return (
              <button
                key={k}
                onClick={() => setSelected(k)}
                aria-label={`${format(d, "EEEE d MMMM")}${m ? `, ${m.tasks} tasks, ${m.events} events` : ""}`}
                aria-pressed={isSel}
                className={cn(
                  "relative grid aspect-square place-items-center rounded-md text-xs transition-colors tabular",
                  !isSameMonth(d, cursor) && "text-subtle-foreground/60",
                  isSel ? "bg-primary text-primary-foreground" : isToday ? "bg-accent text-accent-foreground font-semibold" : "hover:bg-muted",
                )}
              >
                {format(d, "d")}
                {m && !isSel && (
                  <span className="absolute bottom-1 flex gap-0.5">
                    {m.tasks > 0 && <span className="size-1 rounded-full bg-series-1" />}
                    {m.events > 0 && <span className="size-1 rounded-full bg-series-2" />}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-3 border-t border-border pt-3">
          <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">{relativeDay(selected, snapshot.today) === "Today" ? "Today" : formatDay(selected, "EEEE d MMM")}</p>
          {dayItems.length === 0 ? (
            <p className="text-xs text-subtle-foreground">Nothing scheduled.</p>
          ) : (
            <ul className="space-y-1">
              {dayItems.slice(0, 4).map((it) => (
                <li key={it.id} className="flex items-center gap-2 text-xs">
                  <span className={cn("size-1.5 shrink-0 rounded-full", it.kind === "task" ? "bg-series-1" : "bg-series-2")} />
                  <span className="truncate">{it.title}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2 flex gap-3 text-[10px] text-subtle-foreground">
            <span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full bg-series-1" /> Task</span>
            <span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full bg-series-2" /> Date</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/* ───────────────────────── Habits ───────────────────────── */

export function HabitsCard({ snapshot }: { snapshot: Snapshot }) {
  const toggle = useHabitToggle();
  const { habits, habitLogs } = snapshot.data;
  const today = habits.filter((h) => !h.archived && isScheduled(h, snapshot.today));
  const done = today.filter((h) => doneOn(h, habitLogs, snapshot.today)).length;
  const week = weekDays(snapshot.today);
  const order = { morning: 0, anytime: 1, evening: 2 };

  return (
    <Card>
      <CardHeader
        icon={<Repeat />}
        title="Habits"
        description={today.length ? `${done} of ${today.length} today` : "None scheduled today"}
        action={
          <Link to="/habits" className="text-[11px] text-muted-foreground hover:text-foreground">
            Manage
          </Link>
        }
      />
      <CardContent>
        {habits.length === 0 ? (
          <EmptyState
            icon={<Repeat />}
            title="No habits yet"
            body="Start with one tiny habit attached to something you already do."
            action={
              <Button size="sm" onClick={() => openQuickAdd("habit")}>
                <Plus /> New habit
              </Button>
            }
          />
        ) : (
          <ul className="space-y-1">
            {[...today]
              .sort((a, b) => order[a.routine] - order[b.routine])
              .map((h) => {
                const isDone = doneOn(h, habitLogs, snapshot.today);
                const streak = currentStreak(h, habitLogs, snapshot.today);
                return (
                  <li key={h.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted/50">
                    <button
                      onClick={() => void toggle(h, snapshot.today)}
                      aria-label={isDone ? `Undo ${h.name}` : `Check in ${h.name}`}
                      aria-pressed={isDone}
                      className="shrink-0 transition-transform active:scale-90"
                    >
                      {isDone ? <CircleCheck className="size-[18px] text-status-good" /> : <Circle className="size-[18px] text-border-strong" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={cn("truncate text-[13px]", isDone && "text-muted-foreground")}>{h.name}</p>
                      <div className="mt-1 flex gap-[3px]" aria-hidden>
                        {week.map((d) => (
                          <span
                            key={d}
                            className={cn(
                              "h-1 w-3 rounded-full",
                              !isScheduled(h, d) ? "bg-transparent" : doneOn(h, habitLogs, d) ? "bg-status-good" : d < snapshot.today ? "bg-muted-foreground/25" : "bg-muted",
                            )}
                          />
                        ))}
                      </div>
                    </div>
                    {streak > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground tabular" title={`${streak}-day streak`}>
                        <Flame className="size-3.5 text-series-2" /> {streak}
                      </span>
                    )}
                  </li>
                );
              })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/* ───────────────────────── Goals ───────────────────────── */

export function GoalsCard({ snapshot }: { snapshot: Snapshot }) {
  const { goals } = snapshot.data;
  const rank = { urgent: 0, high: 1, medium: 2, low: 3 };
  const active = goals
    .filter((g) => g.status === "active" && g.horizon !== "lifetime")
    .sort((a, b) => rank[a.priority] - rank[b.priority] || (a.deadline ?? "9").localeCompare(b.deadline ?? "9"))
    .slice(0, 4);
  return (
    <Card>
      <CardHeader
        icon={<Target />}
        title="Goal progress"
        description={`${goals.filter((g) => g.status === "active").length} active`}
        action={
          <Link to="/goals" className="text-[11px] text-muted-foreground hover:text-foreground">
            Hierarchy
          </Link>
        }
      />
      <CardContent>
        {active.length === 0 ? (
          <EmptyState
            icon={<Target />}
            title="No active goals"
            body="Define one outcome for this quarter and link tasks to it."
            action={
              <Button size="sm" onClick={() => openQuickAdd("goal")}>
                <Plus /> New goal
              </Button>
            }
          />
        ) : (
          <ul className="space-y-4">
            {active.map((g) => {
              const p = goalProgress(g, goals);
              return (
                <li key={g.id}>
                  <div className="mb-1.5 flex items-baseline gap-2">
                    <p className="min-w-0 flex-1 truncate text-[13px] font-medium">{g.title}</p>
                    <span className="text-xs font-semibold tabular">{p}%</span>
                  </div>
                  <Progress value={p} />
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="size-1.5 rounded-full" style={{ background: AREA_META[g.area].color }} />
                    {HORIZON_LABEL[g.horizon]}
                    {g.milestones.length > 0 && <span>· {g.milestones.filter((m) => m.done).length}/{g.milestones.length} milestones</span>}
                    {g.deadline && <span className="ml-auto">{formatDay(g.deadline, "d MMM yyyy")}</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/* ───────────────────────── Learning ───────────────────────── */

export function LearningCard({ snapshot }: { snapshot: Snapshot }) {
  const { studySessions, cfaTopics } = snapshot.data;
  const weekly = snapshot.profile?.cfaWeeklyHours ?? null;
  const days = lastNDays(7, snapshot.today);
  const rows = days.map((d) => ({
    day: d,
    label: format(parseDay(d), "EEE"),
    minutes: studySessions.filter((s) => s.date === d).reduce((a, s) => a + s.minutes, 0),
  }));
  const week = weekDays(snapshot.today);
  const weekMin = studySessions.filter((s) => week.includes(s.date) && s.track === "cfa").reduce((a, s) => a + s.minutes, 0);
  const daily = weekly ? Math.round((weekly * 60) / 7) : null;
  const cfaProgress = cfaTopics.length ? Math.round(cfaTopics.reduce((a, t) => a + t.progress, 0) / cfaTopics.length) : null;

  return (
    <Card>
      <CardHeader
        icon={<BookOpen />}
        title="Learning"
        description="Study minutes, last 7 days"
        action={
          <Link to="/learning" className="text-[11px] text-muted-foreground hover:text-foreground">
            CFA
          </Link>
        }
      />
      <CardContent>
        <div className="mb-3 grid grid-cols-2 gap-3">
          <Stat
            label="CFA this week"
            value={`${(weekMin / 60).toFixed(1)}h`}
            sub={weekly ? `target ${weekly}h` : "no weekly target set"}
          />
          <Stat label="CFA syllabus" value={cfaProgress == null ? "—" : `${cfaProgress}%`} sub={cfaTopics.length ? `${cfaTopics.filter((t) => t.progress > 0).length}/${cfaTopics.length} topics started` : "topics not set up"} />
        </div>
        {weekly && <Progress value={(weekMin / (weekly * 60)) * 100} tone="series-7" className="mb-4" />}
        {rows.every((r) => r.minutes === 0) ? (
          <EmptyState icon={<BookOpen />} title="No study sessions this week" body="Log sessions from the Focus timer to see them here." />
        ) : (
          <div className="h-32" role="img" aria-label="Study minutes per day for the last 7 days">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 36, left: 0, bottom: 0 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis {...axisProps} width={32} allowDecimals={false} />
                <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.5 }} content={<ChartTooltip format={(v) => minutesLabel(v)} />} />
                {daily && (
                  <ReferenceLine
                    y={daily}
                    stroke="var(--chart-ink)"
                    strokeDasharray="6 4"
                    strokeWidth={1.5}
                    label={{ value: `${daily}m`, position: "right", fill: "var(--chart-ink)", fontSize: 10 }}
                  />
                )}
                <Bar isAnimationActive={false} dataKey="minutes" name="Study" fill="var(--series-7)" radius={[4, 4, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
            <ChartTable caption="Study minutes per day" columns={["Day", "Minutes"]} rows={rows.map((r) => [r.day, r.minutes])} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ───────────────────────── Finance ───────────────────────── */

export function FinanceCard({ snapshot }: { snapshot: Snapshot }) {
  const month = snapshot.today.slice(0, 7);
  const s = monthSummary(snapshot.data.transactions, month);
  const budgets = budgetStatus(snapshot.data.budgets, s).sort((a, b) => b.pct - a.pct);
  const hasData = snapshot.data.transactions.length > 0;

  return (
    <Card>
      <CardHeader
        icon={<Wallet />}
        title="Finance"
        description={`${format(parseDay(`${month}-01`), "MMMM")} · INR`}
        action={
          <Link to="/finance" className="text-[11px] text-muted-foreground hover:text-foreground">
            Details
          </Link>
        }
      />
      <CardContent>
        {!hasData ? (
          <EmptyState icon={<Wallet />} title="No transactions yet" body="Expense tracking arrives in Phase 3. LIFEOS never asks for bank passwords." />
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              <Stat label="Income" value={money(s.income, { compact: true })} />
              <Stat label="Spending" value={money(s.spending, { compact: true })} />
              <Stat
                label="Savings rate"
                value={s.savingsRate == null ? "—" : `${s.savingsRate}%`}
                sub={s.invested ? `${money(s.invested, { compact: true })} invested` : undefined}
              />
            </div>
            <div className="mt-4 space-y-2.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-subtle-foreground">Budgets this month</p>
              {budgets.length === 0 && <p className="text-xs text-subtle-foreground">No budgets set.</p>}
              {budgets.slice(0, 4).map((b) => (
                <div key={b.id}>
                  <div className="mb-1 flex items-baseline justify-between text-xs">
                    <span className="flex items-center gap-1.5">
                      {b.pct >= 100 && <TriangleAlert className="size-3 text-status-critical" aria-label="Over budget" />}
                      {b.category}
                    </span>
                    <span className="text-muted-foreground tabular">
                      {money(b.spent, { compact: true })} / {money(b.monthlyLimit, { compact: true })}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, b.pct)}%`,
                        background: b.pct >= 100 ? "var(--status-critical)" : b.pct >= 85 ? "var(--status-warning)" : "var(--series-3)",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/* ───────────────────────── Fitness & nutrition ───────────────────────── */

export function HealthCard({ snapshot }: { snapshot: Snapshot }) {
  const { workouts, bodyMetrics, meals, waterLogs } = snapshot.data;
  const week = weekDays(snapshot.today);
  const weekWorkouts = workouts.filter((w) => week.includes(w.date));
  const last7 = lastNDays(7, snapshot.today);
  const sleep = bodyMetrics.filter((m) => last7.includes(m.date) && m.sleepHours != null);
  const avgSleep = sleep.length ? sleep.reduce((a, m) => a + (m.sleepHours ?? 0), 0) / sleep.length : null;
  const todayMeals = meals.filter((m) => m.date === snapshot.today);
  const kcal = todayMeals.reduce((a, m) => a + m.calories, 0);
  const protein = todayMeals.reduce((a, m) => a + m.proteinG, 0);
  const water = waterLogs.filter((w) => w.date === snapshot.today).reduce((a, w) => a + w.ml, 0);
  const steps = lastNDays(14, snapshot.today).map((d) => ({
    day: d,
    label: format(parseDay(d), "d MMM"),
    steps: bodyMetrics.find((m) => m.date === d)?.steps ?? null,
  }));
  const hasSteps = steps.some((s) => s.steps != null);

  const tiles: { icon: LucideIcon; label: string; value: string; sub: string }[] = [
    { icon: Dumbbell, label: "Workouts", value: String(weekWorkouts.length), sub: "this week" },
    { icon: Bed, label: "Sleep", value: avgSleep ? `${avgSleep.toFixed(1)}h` : "—", sub: sleep.length ? `avg · ${sleep.length} nights` : "not logged" },
    { icon: Utensils, label: "Calories", value: kcal ? kcal.toLocaleString("en-IN") : "—", sub: kcal ? `${protein}g protein` : "no meals today" },
    { icon: Droplet, label: "Water", value: water ? `${(water / 1000).toFixed(1)}L` : "—", sub: "today" },
  ];

  return (
    <Card>
      <CardHeader
        icon={<HeartPulse />}
        title="Health"
        description="Fitness, sleep and nutrition"
        action={
          <Link to="/fitness" className="text-[11px] text-muted-foreground hover:text-foreground">
            Details
          </Link>
        }
      />
      <CardContent>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {tiles.map((t) => (
            <div key={t.label} className="rounded-lg border border-border bg-muted/30 p-2.5">
              <t.icon className="mb-1.5 size-3.5 text-muted-foreground" />
              <p className="text-base font-semibold tracking-tight">{t.value}</p>
              <p className="text-[10.5px] text-subtle-foreground">
                {t.label} · {t.sub}
              </p>
            </div>
          ))}
        </div>
        {hasSteps && (
          <div className="mt-4">
            <p className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <Footprints className="size-3.5" /> Daily steps, last 14 days
            </p>
            <div className="h-24" role="img" aria-label="Daily steps for the last 14 days">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={steps} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="stepsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--series-2)" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="var(--series-2)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="label" {...axisProps} interval={3} />
                  <YAxis {...axisProps} width={32} tickFormatter={(v: number) => (v >= 1000 ? `${v / 1000}K` : String(v))} />
                  <Tooltip
                    cursor={{ stroke: "var(--chart-axis)", strokeWidth: 1 }}
                    content={<ChartTooltip format={(v) => v.toLocaleString("en-IN")} />}
                  />
                  <Area
                    isAnimationActive={false}
                    type="monotone"
                    dataKey="steps"
                    name="Steps"
                    stroke="var(--series-2)"
                    strokeWidth={2}
                    fill="url(#stepsFill)"
                    connectNulls
                    activeDot={{ r: 4, stroke: "var(--chart-surface)", strokeWidth: 2 }}
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
              <ChartTable caption="Daily steps" columns={["Day", "Steps"]} rows={steps.map((s) => [s.day, s.steps ?? "not logged"])} />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
