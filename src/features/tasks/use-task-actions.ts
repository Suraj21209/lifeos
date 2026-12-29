import { useCreate, useList, useUpdate } from "@/lib/data/hooks";
import { todayKey } from "@/lib/dates";
import { isBlocked, nextOccurrence } from "@/lib/insights/tasks";
import { toast } from "@/components/ui/toaster";
import type { Task } from "@/types/domain";

export function useTaskActions() {
  const all = useList("tasks");
  const update = useUpdate("tasks");
  const create = useCreate("tasks");

  async function toggle(task: Task) {
    if (task.status === "done") {
      await update.mutateAsync({ id: task.id, patch: { status: "todo", completedAt: null } });
      return;
    }
    if (isBlocked(task, all)) {
      toast({ title: "Task is blocked", body: "Finish the task it depends on first.", tone: "warning" });
      return;
    }
    await update.mutateAsync({ id: task.id, patch: { status: "done", completedAt: new Date().toISOString() } });
    const next = nextOccurrence(task, task.dueDate ?? todayKey());
    if (next) {
      const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = task;
      await create.mutateAsync({ ...rest, status: "todo", completedAt: null, dueDate: next });
      toast({ title: "Done — next one scheduled", body: `${task.title} · ${next}` });
    }
  }

  async function reschedule(task: Task, dueDate: string) {
    await update.mutateAsync({ id: task.id, patch: { dueDate } });
  }

  return { toggle, reschedule };
}
