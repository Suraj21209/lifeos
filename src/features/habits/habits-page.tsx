import { useMemo, useState } from "react";
import { format } from "date-fns";
import { Archive, Ellipsis, Flame, Moon, Pencil, Plus, Repeat, Sun, SunMedium, Trash2, Trophy } from "lucide-react";
import { PageHeader } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { EmptyState, ErrorNotice, Skeleton } from "@/components/ui/feedback";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { Stat } from "@/components/charts/chart-kit";
import { toast } from "@/components/ui/toaster";
import { useCollection, useList, useRemove, useUpdate } from "@/lib/data/hooks";
import { cn } from "@/lib/cn";
import { lastNDays, parseDay, todayKey, weekDays } from "@/lib/dates";
import { bestStreak, consistency, currentStreak, doneOn, isScheduled, weakestWeekday } from "@/lib/insights/habits";
import type { Habit, HabitLog, HabitRoutine } from "@/types/domain";
import { HabitForm } from "./habit-form";
import { useHabitToggle } from "./use-habit-toggle";

const ROUTINES: { key: HabitRoutine; label: string; icon: typeof Sun }[] = [
  { key: "morning", label: "Morning routine", icon: SunMedium },
  { key: "anytime", label: "Through the day", icon: Sun },
  { key: "evening", label: "Evening routine", icon: Moon },
];
const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function HabitRow({ habit, logs, days, onEdit }: { habit: Habit; logs: HabitLog[]; days: string[]; onEdit: (h: Habit) => void }) {
  const toggle = useHabitToggle();
  const update = useUpdate("habits");
  const remove = useRemove("habits");
  const today = todayKey();
  const streak = currentStreak(habit, logs, today);
  const best = bestStreak(habit, logs, today, 120);
  const rate = consistency(habit, logs, 30, today);
  const weak = weakestWeekday(habit, logs, today);

  return (
    <li className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-border px-4 py-3 last:border-0 md:grid-cols-[minmax(0,1fr)_auto_auto]">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{habit.name}</p>
        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
          {rate == null ? "Not scheduled recently" : `${rate}% over 30 days`}
          {weak && ` · most missed on ${WEEKDAY[weak.weekday]}s (${weak.missRate}%)`}
        </p>
      </div>
      <div className="col-span-2 row-start-2 flex gap-1 md:col-span-1 md:row-start-auto" role="group" aria-label={`${habit.name}, last ${days.length} days`}>
        {days.map((d) => {
          const scheduled = isScheduled(habit, d);
          const done = doneOn(habit, logs, d);
          return (
            <button
              key={d}
              disabled={!scheduled && !done}
              onClick={() => void toggle(habit, d)}
              title={`${format(parseDay(d), "EEE d MMM")}${done ? " · done" : scheduled ? "" : " · not scheduled"}`}
              aria-label={`${format(parseDay(d), "EEEE d MMMM")}: ${done ? "done" : scheduled ? "not done" : "not scheduled"}`}
              aria-pressed={done}
              className={cn(
                "size-6 rounded-[5px] border text-[9px] font-medium transition-colors tabular",
                done
                  ? "border-transparent bg-status-good text-white"
                  : scheduled
                    ? d === today
                      ? "border-primary/60 hover:bg-primary/10"
                      : "border-border-strong hover:bg-muted"
                    : "border-transparent bg-muted/40 text-transparent",
              )}
            >
              {format(parseDay(d), "d")}
            </button>
          );
        })}
      </div>
      <div className="col-start-2 row-start-1 flex items-center gap-3 md:col-start-auto md:row-start-auto">
        <span className="inline-flex w-10 items-center gap-1 text-xs font-semibold tabular" title={`Current streak · best ${best}`}>
          <Flame className={cn("size-3.5", streak > 0 ? "text-series-2" : "text-muted-foreground")} /> {streak}
        </span>
        <Menu>
          <MenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Habit actions">
              <Ellipsis />
            </Button>
          </MenuTrigger>
          <MenuContent align="end">
            <MenuItem onSelect={() => onEdit(habit)}>
              <Pencil /> Edit
            </MenuItem>
            <MenuItem onSelect={() => void update.mutateAsync({ id: habit.id, patch: { archived: true } }).then(() => toast({ title: "Habit archived" }))}>
              <Archive /> Archive
            </MenuItem>
            <MenuSeparator />
            <MenuItem
              className="text-danger data-[highlighted]:text-danger [&_svg]:text-danger"
              onSelect={() => {
                if (confirm(`Delete "${habit.name}" and its history?`)) void remove.mutateAsync(habit.id).then(() => toast({ title: "Habit deleted" }));
              }}
            >
              <Trash2 /> Delete
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </li>
  );
}

export default function HabitsPage() {
  const q = useCollection("habits");
  const logs = useList("habitLogs");
  const update = useUpdate("habits");
  const [editing, setEditing] = useState<Habit | null>(null);
  const [creating, setCreating] = useState(false);
  const today = todayKey();
  const days = lastNDays(14, today);
  const habits = useMemo(() => q.data ?? [], [q.data]);
  const active = habits.filter((h) => !h.archived);
  const archived = habits.filter((h) => h.archived);

  const stats = useMemo(() => {
    const week = weekDays(today).filter((d) => d <= today);
    let scheduled = 0;
    let done = 0;
    for (const h of active)
      for (const d of week)
        if (isScheduled(h, d)) {
          scheduled++;
          if (doneOn(h, logs, d)) done++;
        }
    const todayScheduled = active.filter((h) => isScheduled(h, today));
    const best = active.map((h) => ({ h, s: currentStreak(h, logs, today) })).sort((a, b) => b.s - a.s)[0];
    return {
      week: scheduled ? Math.round((done / scheduled) * 100) : null,
      today: `${todayScheduled.filter((h) => doneOn(h, logs, today)).length}/${todayScheduled.length}`,
      best,
    };
  }, [active, logs, today]);

  return (
    <>
      <PageHeader
        title="Habits & routines"
        description="Check in daily. Tap any past day in the grid to backfill. Streaks only count scheduled days."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus /> New habit
          </Button>
        }
      />
      {q.error && <ErrorNotice error={q.error} />}
      {q.isLoading ? (
        <Skeleton className="h-64" />
      ) : active.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            icon={<Repeat />}
            title="Build your first routine"
            body="Pick something you can do in under two minutes, attached to an existing cue, like water after waking."
            action={
              <Button onClick={() => setCreating(true)}>
                <Plus /> New habit
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <div className="mb-4 grid grid-cols-3 gap-4">
            <Card className="p-4">
              <Stat label="Today" value={stats.today} sub="habits checked in" />
            </Card>
            <Card className="p-4">
              <Stat label="This week" value={stats.week == null ? "—" : `${stats.week}%`} sub="of scheduled check-ins" />
            </Card>
            <Card className="p-4">
              <Stat
                label="Longest active streak"
                value={
                  <span className="inline-flex items-center gap-1.5">
                    <Trophy className="size-4 text-series-4" /> {stats.best?.s ?? 0}
                  </span>
                }
                sub={stats.best && stats.best.s > 0 ? stats.best.h.name : "start one today"}
              />
            </Card>
          </div>
          <div className="space-y-4">
            {ROUTINES.map((r) => {
              const list = active.filter((h) => h.routine === r.key);
              if (!list.length) return null;
              return (
                <Card key={r.key} className="overflow-hidden">
                  <CardHeader icon={<r.icon />} title={r.label} description={`${list.length} habit${list.length > 1 ? "s" : ""}`} className="border-b border-border pb-3" />
                  <ul>
                    {list.map((h) => (
                      <HabitRow key={h.id} habit={h} logs={logs} days={days} onEdit={setEditing} />
                    ))}
                  </ul>
                </Card>
              );
            })}
          </div>
        </>
      )}
      {archived.length > 0 && (
        <Card className="mt-4">
          <CardHeader icon={<Archive />} title="Archived" description="History is kept" />
          <CardContent>
            <ul className="space-y-1">
              {archived.map((h) => (
                <li key={h.id} className="flex items-center justify-between text-sm text-muted-foreground">
                  {h.name}
                  <Button size="sm" variant="ghost" onClick={() => void update.mutateAsync({ id: h.id, patch: { archived: false } })}>
                    Restore
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      <Dialog open={creating || editing !== null} onOpenChange={(o) => !o && (setCreating(false), setEditing(null))}>
        {(creating || editing) && (
          <DialogContent title={editing ? "Edit habit" : "New habit"}>
            <HabitForm
              habit={editing ?? undefined}
              onDone={() => {
                setCreating(false);
                setEditing(null);
              }}
            />
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
