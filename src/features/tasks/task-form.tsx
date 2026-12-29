import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import { useCreate, useList, useUpdate } from "@/lib/data/hooks";
import { AREA_META } from "@/lib/insights/areas";
import { LIFE_AREAS, type Task } from "@/types/domain";
import { todayKey } from "@/lib/dates";

const optionalNumber = (v: unknown) => (v === "" || v == null || Number.isNaN(Number(v)) ? null : Number(v));
const optionalString = (v: unknown) => (v === "" || v == null ? null : String(v));

const schema = z.object({
  title: z.string().trim().min(1, "Give the task a title").max(200, "Keep it under 200 characters"),
  notes: z.string().max(2000),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  area: z.enum(LIFE_AREAS),
  dueDate: z.string().nullable(),
  scheduledStart: z.string().nullable(),
  estimateMin: z.number().int().min(5, "At least 5 minutes").max(720, "Split anything over 12h").nullable(),
  goalId: z.string().nullable(),
  blockedBy: z.string().nullable(),
  recurrence: z.enum(["none", "daily", "weekdays", "weekly", "monthly"]),
});
type Values = z.infer<typeof schema>;

export function TaskForm({ task, defaults, onDone }: { task?: Task; defaults?: Partial<Values>; onDone: () => void }) {
  const goals = useList("goals").filter((g) => g.status === "active");
  const tasks = useList("tasks").filter((t) => t.status !== "done" && t.id !== task?.id);
  const create = useCreate("tasks");
  const update = useUpdate("tasks");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: task?.title ?? "",
      notes: task?.notes ?? "",
      priority: task?.priority ?? "medium",
      area: task?.area ?? "personal",
      dueDate: task ? task.dueDate : todayKey(),
      scheduledStart: task?.scheduledStart ?? null,
      estimateMin: task?.estimateMin ?? 30,
      goalId: task?.goalId ?? null,
      blockedBy: task?.dependsOn[0] ?? null,
      recurrence: task?.recurrence ?? "none",
      ...defaults,
    },
  });

  const onSubmit = async ({ blockedBy, ...v }: Values) => {
    const payload = { ...v, dependsOn: blockedBy ? [blockedBy] : [] };
    if (task) {
      await update.mutateAsync({ id: task.id, patch: payload });
      toast({ title: "Task updated" });
    } else {
      await create.mutateAsync({ ...payload, status: "todo", completedAt: null });
      toast({ title: "Task added", body: v.title });
    }
    onDone();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
      <Field label="Title" htmlFor="t-title" error={errors.title?.message}>
        <Input id="t-title" autoFocus placeholder="What needs doing?" aria-invalid={!!errors.title} {...register("title")} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Priority" htmlFor="t-pri">
          <Select id="t-pri" {...register("priority")}>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </Select>
        </Field>
        <Field label="Area" htmlFor="t-area">
          <Select id="t-area" {...register("area")}>
            {LIFE_AREAS.map((a) => (
              <option key={a} value={a}>
                {AREA_META[a].label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Due" htmlFor="t-due">
          <Input id="t-due" type="date" {...register("dueDate", { setValueAs: optionalString })} />
        </Field>
        <Field label="Time block (optional)" htmlFor="t-start">
          <Input id="t-start" type="time" {...register("scheduledStart", { setValueAs: optionalString })} />
        </Field>
        <Field label="Estimate (min)" htmlFor="t-est" error={errors.estimateMin?.message}>
          <Input id="t-est" type="number" min={5} step={5} {...register("estimateMin", { setValueAs: optionalNumber })} />
        </Field>
        <Field label="Repeats" htmlFor="t-rec">
          <Select id="t-rec" {...register("recurrence")}>
            <option value="none">Never</option>
            <option value="daily">Daily</option>
            <option value="weekdays">Weekdays</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </Select>
        </Field>
      </div>
      <Field label="Contributes to goal" htmlFor="t-goal" hint="Links today's work to a long-term outcome.">
        <Select id="t-goal" {...register("goalId", { setValueAs: optionalString })}>
          <option value="">No goal</option>
          {goals.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Blocked by" htmlFor="t-dep">
        <Select id="t-dep" {...register("blockedBy", { setValueAs: optionalString })}>
          <option value="">Nothing</option>
          {tasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Notes" htmlFor="t-notes">
        <Textarea id="t-notes" rows={3} {...register("notes")} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {task ? "Save changes" : "Add task"}
        </Button>
      </div>
    </form>
  );
}
