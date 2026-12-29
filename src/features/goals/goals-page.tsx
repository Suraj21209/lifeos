import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Ellipsis,
  GitBranch,
  ListTodo,
  Pause,
  Pencil,
  Play,
  Plus,
  Target,
  Trash2,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/layout/app-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, Progress, Tabs, TabsList, TabsTrigger } from "@/components/ui/controls";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { EmptyState, ErrorNotice, Ring, Skeleton } from "@/components/ui/feedback";
import { Input } from "@/components/ui/input";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { toast } from "@/components/ui/toaster";
import { openQuickAdd } from "@/components/layout/quick-add";
import { useCollection, useList, useRemove, useUpdate } from "@/lib/data/hooks";
import { cn } from "@/lib/cn";
import { formatDay, todayKey } from "@/lib/dates";
import { newId } from "@/lib/id";
import { AREA_META } from "@/lib/insights/areas";
import { buildGoalTree, goalProgress, HORIZON_LABEL, type GoalNode } from "@/lib/insights/goals";
import { GOAL_HORIZONS, type Goal } from "@/types/domain";
import { GoalForm } from "./goal-form";

const STATUS_BADGE: Record<Goal["status"], { label: string; variant: "good" | "default" | "outline" | "critical" }> = {
  active: { label: "Active", variant: "outline" },
  completed: { label: "Completed", variant: "good" },
  paused: { label: "Paused", variant: "default" },
  abandoned: { label: "Dropped", variant: "critical" },
};

function GoalActions({ goal, onEdit, onAddChild }: { goal: Goal; onEdit: () => void; onAddChild: () => void }) {
  const update = useUpdate("goals");
  const remove = useRemove("goals");
  const setStatus = (status: Goal["status"]) =>
    update.mutateAsync({ id: goal.id, patch: { status } }).then(() => toast({ title: `Goal ${status === "active" ? "resumed" : status}` }));
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Goal actions" onClick={(e) => e.stopPropagation()}>
          <Ellipsis />
        </Button>
      </MenuTrigger>
      <MenuContent align="end">
        <MenuItem onSelect={onEdit}>
          <Pencil /> Edit
        </MenuItem>
        <MenuItem onSelect={onAddChild}>
          <GitBranch /> Add sub-goal
        </MenuItem>
        {goal.status !== "completed" && (
          <MenuItem onSelect={() => void setStatus("completed")}>
            <CircleCheck /> Mark complete
          </MenuItem>
        )}
        {goal.status === "active" ? (
          <MenuItem onSelect={() => void setStatus("paused")}>
            <Pause /> Pause
          </MenuItem>
        ) : (
          <MenuItem onSelect={() => void setStatus("active")}>
            <Play /> Reactivate
          </MenuItem>
        )}
        <MenuSeparator />
        <MenuItem
          className="text-danger data-[highlighted]:text-danger [&_svg]:text-danger"
          onSelect={() => {
            if (confirm(`Delete "${goal.title}"? Sub-goals move to the top level.`)) void remove.mutateAsync(goal.id).then(() => toast({ title: "Goal deleted" }));
          }}
        >
          <Trash2 /> Delete
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

function GoalRow({ node, all, onOpen, onEdit, onAddChild }: { node: GoalNode; all: Goal[]; onOpen: (g: Goal) => void; onEdit: (g: Goal) => void; onAddChild: (g: Goal) => void }) {
  const [open, setOpen] = useState(node.depth < 2);
  const g = node.goal;
  const p = goalProgress(g, all);
  return (
    <li>
      <div
        className={cn("group flex items-center gap-2 border-b border-border py-2.5 pr-3 hover:bg-muted/30", g.status !== "active" && "opacity-70")}
        style={{ paddingLeft: 12 + node.depth * 22 }}
      >
        <button
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? "Collapse" : "Expand"}
          className={cn("grid size-5 place-items-center rounded text-muted-foreground hover:bg-muted", !node.children.length && "invisible")}
        >
          <ChevronRight className={cn("size-3.5 transition-transform", open && "rotate-90")} />
        </button>
        <span className="size-2 shrink-0 rounded-full" style={{ background: AREA_META[g.area].color }} title={AREA_META[g.area].label} />
        <button className="min-w-0 flex-1 text-left" onClick={() => onOpen(g)}>
          <p className="truncate text-sm font-medium">{g.title}</p>
        </button>
        <Badge variant="outline" className="hidden sm:inline-flex">
          {HORIZON_LABEL[g.horizon]}
        </Badge>
        {g.status !== "active" && <Badge variant={STATUS_BADGE[g.status].variant}>{STATUS_BADGE[g.status].label}</Badge>}
        <div className="hidden w-28 items-center gap-2 md:flex">
          <Progress value={p} className="flex-1" />
          <span className="w-8 text-right text-xs tabular text-muted-foreground">{p}%</span>
        </div>
        <GoalActions goal={g} onEdit={() => onEdit(g)} onAddChild={() => onAddChild(g)} />
      </div>
      {open && node.children.length > 0 && (
        <ul>
          {node.children.map((c) => (
            <GoalRow key={c.goal.id} node={c} all={all} onOpen={onOpen} onEdit={onEdit} onAddChild={onAddChild} />
          ))}
        </ul>
      )}
    </li>
  );
}

function GoalDetail({ goal, all, onEdit }: { goal: Goal; all: Goal[]; onEdit: () => void }) {
  const update = useUpdate("goals");
  const tasks = useList("tasks").filter((t) => t.goalId === goal.id);
  const [newMs, setNewMs] = useState("");
  const p = goalProgress(goal, all);
  const parent = all.find((g) => g.id === goal.parentId);
  const children = all.filter((g) => g.parentId === goal.id);

  const setMilestones = (milestones: Goal["milestones"]) => update.mutateAsync({ id: goal.id, patch: { milestones } });
  const addMs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMs.trim()) return;
    await setMilestones([...goal.milestones, { id: newId(), title: newMs.trim(), done: false, dueDate: null }]);
    setNewMs("");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Ring value={p} size={84} stroke={7} color={AREA_META[goal.area].color}>
          <span className="text-lg font-semibold">{p}%</span>
        </Ring>
        <div className="min-w-0 space-y-1.5 text-xs text-muted-foreground">
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="outline">{HORIZON_LABEL[goal.horizon]}</Badge>
            <Badge variant="outline">{AREA_META[goal.area].label}</Badge>
            <Badge variant={STATUS_BADGE[goal.status].variant}>{STATUS_BADGE[goal.status].label}</Badge>
          </div>
          {goal.deadline && (
            <p className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5" /> Due {formatDay(goal.deadline, "d MMM yyyy")}
            </p>
          )}
          {parent && <p className="truncate">Serves: {parent.title}</p>}
        </div>
      </div>
      {goal.description && <p className="text-sm leading-relaxed text-foreground/90">{goal.description}</p>}

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle-foreground">Milestones</h3>
        <ul className="space-y-1">
          {goal.milestones.map((m) => (
            <li key={m.id} className="group flex items-center gap-2.5 rounded-md px-1 py-1 hover:bg-muted/40">
              <Checkbox
                checked={m.done}
                onCheckedChange={(v) => void setMilestones(goal.milestones.map((x) => (x.id === m.id ? { ...x, done: v === true } : x)))}
                aria-label={m.title}
              />
              <span className={cn("flex-1 text-sm", m.done && "text-muted-foreground line-through")}>{m.title}</span>
              {m.dueDate && <span className="text-[11px] text-subtle-foreground">{formatDay(m.dueDate)}</span>}
              <button
                aria-label={`Remove ${m.title}`}
                onClick={() => void setMilestones(goal.milestones.filter((x) => x.id !== m.id))}
                className="text-muted-foreground opacity-0 hover:text-danger group-hover:opacity-100 focus:opacity-100"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
        <form onSubmit={addMs} className="mt-2 flex gap-2">
          <Input value={newMs} onChange={(e) => setNewMs(e.target.value)} placeholder="Add a milestone" className="h-8" maxLength={160} aria-label="New milestone" />
          <Button size="sm" type="submit" variant="secondary">
            Add
          </Button>
        </form>
        {goal.milestones.length === 0 && children.length === 0 && (
          <p className="mt-2 text-[11px] text-subtle-foreground">Without milestones or sub-goals, progress uses the manual value ({goal.progress}%).</p>
        )}
      </section>

      {children.length > 0 && (
        <section>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-subtle-foreground">Sub-goals</h3>
          <ul className="space-y-2">
            {children.map((c) => (
              <li key={c.id} className="flex items-center gap-3 text-sm">
                <span className="min-w-0 flex-1 truncate">{c.title}</span>
                <Progress value={goalProgress(c, all)} className="w-20" />
                <span className="w-8 text-right text-xs tabular text-muted-foreground">{goalProgress(c, all)}%</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-subtle-foreground">Linked tasks</h3>
          <Button size="sm" variant="ghost" onClick={() => openQuickAdd("task")}>
            <Plus /> Task
          </Button>
        </div>
        {tasks.length === 0 ? (
          <p className="text-xs text-muted-foreground">No tasks yet. A goal without a next action tends to stall.</p>
        ) : (
          <ul className="space-y-1.5">
            {tasks.map((t) => (
              <li key={t.id} className="flex items-center gap-2 text-sm">
                <ListTodo className={cn("size-3.5", t.status === "done" ? "text-status-good" : "text-muted-foreground")} />
                <span className={cn("flex-1 truncate", t.status === "done" && "text-muted-foreground line-through")}>{t.title}</span>
                {t.dueDate && <span className="text-[11px] text-subtle-foreground">{formatDay(t.dueDate)}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
      <Button variant="secondary" onClick={onEdit} className="w-full">
        <Pencil /> Edit goal
      </Button>
    </div>
  );
}

export default function GoalsPage() {
  const q = useCollection("goals");
  const goals = useMemo(() => q.data ?? [], [q.data]);
  const [view, setView] = useState<"tree" | "horizon">("tree");
  const [showInactive, setShowInactive] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState<{ goal?: Goal; parent?: Goal } | null>(null);

  const visible = showInactive ? goals : goals.filter((g) => g.status === "active");
  const tree = useMemo(() => buildGoalTree(visible), [visible]);
  const opened = goals.find((g) => g.id === openId) ?? null;
  const today = todayKey();
  const active = goals.filter((g) => g.status === "active");
  const overdue = active.filter((g) => g.deadline && g.deadline < today).length;
  const avg = active.length ? Math.round(active.reduce((a, g) => a + goalProgress(g, goals), 0) / active.length) : 0;

  return (
    <>
      <PageHeader
        title="Goals"
        description="From lifetime vision to this week. Progress rolls up from milestones and sub-goals automatically."
        actions={
          <Button onClick={() => setForm({})}>
            <Plus /> New goal
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs value={view} onValueChange={(v) => setView(v as "tree" | "horizon")}>
          <TabsList>
            <TabsTrigger value="tree">
              <GitBranch /> Hierarchy
            </TabsTrigger>
            <TabsTrigger value="horizon">
              <CalendarDays /> By horizon
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <Checkbox checked={showInactive} onCheckedChange={(v) => setShowInactive(v === true)} /> Show completed & paused
        </label>
        <p className="ml-auto text-xs text-muted-foreground">
          {active.length} active · avg {avg}% {overdue > 0 && <span className="text-danger">· {overdue} past deadline</span>}
        </p>
      </div>

      {q.error && <ErrorNotice error={q.error} />}
      {q.isLoading ? (
        <Skeleton className="h-72" />
      ) : visible.length === 0 ? (
        <Card className="p-8">
          <EmptyState
            icon={<Target />}
            title="Start with one meaningful outcome"
            body="Write a lifetime or 5-year goal, then break it into an annual goal and this quarter's milestone."
            action={
              <Button onClick={() => setForm({})}>
                <Plus /> New goal
              </Button>
            }
          />
        </Card>
      ) : view === "tree" ? (
        <Card className="overflow-hidden">
          <ul>
            {tree.map((n) => (
              <GoalRow
                key={n.goal.id}
                node={n}
                all={goals}
                onOpen={(g) => setOpenId(g.id)}
                onEdit={(g) => setForm({ goal: g })}
                onAddChild={(g) => setForm({ parent: g })}
              />
            ))}
          </ul>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {GOAL_HORIZONS.map((h) => {
            const list = visible.filter((g) => g.horizon === h);
            return (
              <Card key={h} className="p-4">
                <p className="mb-3 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-subtle-foreground">
                  {HORIZON_LABEL[h]} <span className="tabular">{list.length}</span>
                </p>
                {list.length === 0 ? (
                  <p className="text-xs text-subtle-foreground">None</p>
                ) : (
                  <ul className="space-y-3">
                    {list.map((g) => (
                      <li key={g.id}>
                        <button className="w-full text-left" onClick={() => setOpenId(g.id)}>
                          <p className="mb-1.5 text-[13px] font-medium leading-snug">{g.title}</p>
                          <Progress value={goalProgress(g, goals)} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={!!opened} onOpenChange={(o) => !o && setOpenId(null)}>
        {opened && (
          <DialogContent side="right" title={opened.title} className="overflow-y-auto scrollbar-thin">
            <GoalDetail
              goal={opened}
              all={goals}
              onEdit={() => {
                setOpenId(null);
                setForm({ goal: opened });
              }}
            />
          </DialogContent>
        )}
      </Dialog>
      <Dialog open={form !== null} onOpenChange={(o) => !o && setForm(null)}>
        {form && (
          <DialogContent title={form.goal ? "Edit goal" : form.parent ? `Sub-goal of “${form.parent.title}”` : "New goal"}>
            <GoalForm
              goal={form.goal}
              defaults={form.parent ? { parentId: form.parent.id, area: form.parent.area } : undefined}
              onDone={() => setForm(null)}
            />
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
