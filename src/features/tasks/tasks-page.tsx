import { useMemo, useState } from "react";
import {
  CalendarArrowUp,
  Ellipsis,
  GitBranch,
  ListTodo,
  Pencil,
  Plus,
  Repeat,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { PageHeader } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { EmptyState, ErrorNotice, Skeleton } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/input";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { toast } from "@/components/ui/toaster";
import { useCollection, useCreate, useList, useRemove } from "@/lib/data/hooks";
import { cn } from "@/lib/cn";
import { daysBetween, relativeDay, shiftDay, todayKey } from "@/lib/dates";
import { minutesLabel } from "@/lib/format";
import { AREA_META } from "@/lib/insights/areas";
import { byPriority, isBlocked, isOverdue } from "@/lib/insights/tasks";
import { LIFE_AREAS, type LifeArea, type Task } from "@/types/domain";
import { TaskForm } from "./task-form";
import { useTaskActions } from "./use-task-actions";

type View = "today" | "upcoming" | "all" | "done";

function groupFor(t: Task, today: string): string {
  if (t.status === "done") return "Completed";
  if (!t.dueDate) return "No date";
  if (t.dueDate < today) return "Overdue";
  const d = daysBetween(today, t.dueDate);
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d < 7) return "This week";
  return "Later";
}
const GROUP_ORDER = ["Overdue", "Today", "Tomorrow", "This week", "Later", "No date", "Completed"];

const PRIORITY_DOT: Record<Task["priority"], string> = {
  urgent: "var(--status-critical)",
  high: "var(--status-serious)",
  medium: "var(--chart-ink)",
  low: "var(--chart-axis)",
};

function Row({ task, all, onEdit }: { task: Task; all: Task[]; onEdit: (t: Task) => void }) {
  const { toggle, reschedule } = useTaskActions();
  const remove = useRemove("tasks");
  const goals = useList("goals");
  const today = todayKey();
  const blocked = isBlocked(task, all);
  const done = task.status === "done";
  const goal = goals.find((g) => g.id === task.goalId);
  const blocker = task.dependsOn.map((id) => all.find((t) => t.id === id)).find((t) => t && t.status !== "done");

  return (
    <li className="group flex items-start gap-3 border-b border-border px-4 py-3 last:border-0 hover:bg-muted/30">
      <Checkbox
        className="mt-0.5"
        checked={done}
        disabled={blocked && !done}
        onCheckedChange={() => void toggle(task)}
        aria-label={done ? `Reopen "${task.title}"` : `Complete "${task.title}"`}
      />
      <button className="min-w-0 flex-1 text-left" onClick={() => onEdit(task)}>
        <p className={cn("text-sm", done && "text-muted-foreground line-through")}>{task.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5" title={`${task.priority} priority`}>
            <span className="size-1.5 rounded-full" style={{ background: PRIORITY_DOT[task.priority] }} />
            {task.priority}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-1.5 rounded-full" style={{ background: AREA_META[task.area].color }} />
            {AREA_META[task.area].label}
          </span>
          {task.dueDate && (
            <span className={cn(isOverdue(task, today) && "inline-flex items-center gap-1 text-danger")}>
              {isOverdue(task, today) && <TriangleAlert className="size-3" />}
              {relativeDay(task.dueDate, today)}
              {task.scheduledStart && ` · ${task.scheduledStart}`}
            </span>
          )}
          {task.estimateMin && <span>{minutesLabel(task.estimateMin)}</span>}
          {task.recurrence !== "none" && (
            <span className="inline-flex items-center gap-1">
              <Repeat className="size-3" /> {task.recurrence}
            </span>
          )}
          {blocker && (
            <span className="inline-flex items-center gap-1">
              <GitBranch className="size-3" /> after “{blocker.title}”
            </span>
          )}
          {goal && <span className="truncate">→ {goal.title}</span>}
        </div>
      </button>
      <Menu>
        <MenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="Task actions" className="opacity-60 group-hover:opacity-100">
            <Ellipsis />
          </Button>
        </MenuTrigger>
        <MenuContent align="end">
          <MenuItem onSelect={() => onEdit(task)}>
            <Pencil /> Edit
          </MenuItem>
          {!done && (
            <MenuItem onSelect={() => void reschedule(task, shiftDay(today, 1)).then(() => toast({ title: "Moved to tomorrow" }))}>
              <CalendarArrowUp /> Move to tomorrow
            </MenuItem>
          )}
          <MenuSeparator />
          <MenuItem
            className="text-danger data-[highlighted]:text-danger [&_svg]:text-danger"
            onSelect={() => void remove.mutateAsync(task.id).then(() => toast({ title: "Task deleted", body: task.title }))}
          >
            <Trash2 /> Delete
          </MenuItem>
        </MenuContent>
      </Menu>
    </li>
  );
}

export default function TasksPage() {
  const q = useCollection("tasks");
  const tasks = useMemo(() => q.data ?? [], [q.data]);
  const create = useCreate("tasks");
  const [view, setView] = useState<View>("today");
  const [area, setArea] = useState<LifeArea | "all">("all");
  const [quick, setQuick] = useState("");
  const [editing, setEditing] = useState<Task | null>(null);
  const [creating, setCreating] = useState(false);
  const today = todayKey();

  const visible = useMemo(() => {
    const f = tasks.filter((t) => {
      if (area !== "all" && t.area !== area) return false;
      switch (view) {
        case "today":
          return t.status !== "done" ? !!t.dueDate && t.dueDate <= today : t.completedAt?.slice(0, 10) === today;
        case "upcoming":
          return t.status !== "done" && (!t.dueDate || t.dueDate > today);
        case "done":
          return t.status === "done";
        default:
          return true;
      }
    });
    const groups = new Map<string, Task[]>();
    for (const t of f.sort(byPriority)) {
      const g = groupFor(t, today);
      groups.set(g, [...(groups.get(g) ?? []), t]);
    }
    if (view === "done") groups.get("Completed")?.sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
    return GROUP_ORDER.filter((g) => groups.has(g)).map((g) => ({ name: g, items: groups.get(g)! }));
  }, [tasks, view, area, today]);

  const counts = {
    today: tasks.filter((t) => t.status !== "done" && t.dueDate && t.dueDate <= today).length,
    upcoming: tasks.filter((t) => t.status !== "done" && (!t.dueDate || t.dueDate > today)).length,
  };

  const quickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = quick.trim();
    if (!title) return;
    await create.mutateAsync({
      title,
      notes: "",
      status: "todo",
      priority: "medium",
      area: area === "all" ? "personal" : area,
      dueDate: view === "upcoming" ? shiftDay(today, 1) : today,
      estimateMin: 30,
      goalId: null,
      dependsOn: [],
      recurrence: "none",
      completedAt: null,
      scheduledStart: null,
    });
    setQuick("");
  };

  return (
    <>
      <PageHeader
        title="Tasks"
        description="Everything you've committed to, prioritised and linked to the goals it serves."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus /> New task
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs value={view} onValueChange={(v) => setView(v as View)}>
          <TabsList>
            <TabsTrigger value="today">
              Today {counts.today > 0 && <span className="text-subtle-foreground">{counts.today}</span>}
            </TabsTrigger>
            <TabsTrigger value="upcoming">
              Upcoming {counts.upcoming > 0 && <span className="text-subtle-foreground">{counts.upcoming}</span>}
            </TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="done">Done</TabsTrigger>
          </TabsList>
        </Tabs>
        <Select value={area} onChange={(e) => setArea(e.target.value as LifeArea | "all")} className="w-40" aria-label="Filter by area">
          <option value="all">All areas</option>
          {LIFE_AREAS.map((a) => (
            <option key={a} value={a}>
              {AREA_META[a].label}
            </option>
          ))}
        </Select>
      </div>

      <Card className="overflow-hidden">
        {view !== "done" && (
          <form onSubmit={quickAdd} className="flex items-center gap-3 border-b border-border px-4 py-2.5">
            <Plus className="size-4 text-muted-foreground" />
            <Input
              value={quick}
              onChange={(e) => setQuick(e.target.value)}
              placeholder={`Add a task for ${view === "upcoming" ? "tomorrow" : "today"} and press Enter`}
              className="h-8 border-0 bg-transparent px-0 focus-visible:ring-0"
              aria-label="Quick add task"
              maxLength={200}
            />
          </form>
        )}
        {q.error ? (
          <div className="p-4">
            <ErrorNotice error={q.error} />
          </div>
        ) : q.isLoading ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : visible.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<ListTodo />}
              title={view === "done" ? "Nothing completed yet" : view === "today" ? "Clear for today" : "Nothing here"}
              body={view === "today" ? "No open tasks due today or overdue. Add one above, or plan ahead in Upcoming." : "Tasks you add will show up here."}
            />
          </div>
        ) : (
          visible.map((g) => (
            <section key={g.name}>
              <h2 className="flex items-center gap-2 bg-muted/30 px-4 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-subtle-foreground">
                {g.name}
                <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                  {g.items.length}
                </Badge>
              </h2>
              <ul>
                {g.items.map((t) => (
                  <Row key={t.id} task={t} all={tasks} onEdit={setEditing} />
                ))}
              </ul>
            </section>
          ))
        )}
      </Card>

      <Dialog open={creating || editing !== null} onOpenChange={(o) => !o && (setCreating(false), setEditing(null))}>
        {(creating || editing) && (
          <DialogContent title={editing ? "Edit task" : "New task"}>
            <TaskForm
              task={editing ?? undefined}
              defaults={area !== "all" && !editing ? { area } : undefined}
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
