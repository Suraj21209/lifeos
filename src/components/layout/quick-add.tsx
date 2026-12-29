import { useSyncExternalStore } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { TaskForm } from "@/features/tasks/task-form";
import { HabitForm } from "@/features/habits/habit-form";
import { GoalForm } from "@/features/goals/goal-form";

export type QuickAddKind = "task" | "habit" | "goal";
let open: QuickAddKind | null = null;
const listeners = new Set<() => void>();

export function openQuickAdd(kind: QuickAddKind) {
  open = kind;
  listeners.forEach((l) => l());
}
function close() {
  open = null;
  listeners.forEach((l) => l());
}

const META: Record<QuickAddKind, { title: string; description: string }> = {
  task: { title: "New task", description: "Capture it now; plan it later." },
  habit: { title: "New habit", description: "Small, specific and scheduled." },
  goal: { title: "New goal", description: "Place it in your hierarchy so daily work rolls up to it." },
};

/** One host for global quick-add dialogs, opened from the topbar, palette, or keyboard. */
export function QuickAddHost() {
  const kind = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => open,
  );
  return (
    <Dialog open={kind !== null} onOpenChange={(o) => !o && close()}>
      {kind && (
        <DialogContent title={META[kind].title} description={META[kind].description}>
          {kind === "task" && <TaskForm onDone={close} />}
          {kind === "habit" && <HabitForm onDone={close} />}
          {kind === "goal" && <GoalForm onDone={close} />}
        </DialogContent>
      )}
    </Dialog>
  );
}
