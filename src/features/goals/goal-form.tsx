import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import { useCreate, useList, useUpdate } from "@/lib/data/hooks";
import { AREA_META } from "@/lib/insights/areas";
import { HORIZON_LABEL } from "@/lib/insights/goals";
import { GOAL_HORIZONS, LIFE_AREAS, type Goal } from "@/types/domain";

const schema = z.object({
  title: z.string().trim().min(1, "Name the goal").max(160),
  description: z.string().max(2000),
  horizon: z.enum(GOAL_HORIZONS),
  area: z.enum(LIFE_AREAS),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  deadline: z.string().nullable(),
  progress: z.number().min(0).max(100),
  parentId: z.string().nullable(),
});
type Values = z.infer<typeof schema>;

export function GoalForm({ goal, defaults, onDone }: { goal?: Goal; defaults?: Partial<Values>; onDone: () => void }) {
  const goals = useList("goals").filter((g) => g.id !== goal?.id && g.status !== "abandoned");
  const create = useCreate("goals");
  const update = useUpdate("goals");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: goal?.title ?? "",
      description: goal?.description ?? "",
      horizon: goal?.horizon ?? "quarterly",
      area: goal?.area ?? "career",
      priority: goal?.priority ?? "medium",
      deadline: goal?.deadline ?? null,
      progress: goal?.progress ?? 0,
      parentId: goal?.parentId ?? null,
      ...defaults,
    },
  });

  const onSubmit = async (v: Values) => {
    if (goal) await update.mutateAsync({ id: goal.id, patch: v });
    else await create.mutateAsync({ ...v, status: "active", milestones: [] });
    toast({ title: goal ? "Goal updated" : "Goal created", body: v.title });
    onDone();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
      <Field label="Goal" htmlFor="g-title" error={errors.title?.message}>
        <Input id="g-title" autoFocus placeholder="An outcome, not an activity" aria-invalid={!!errors.title} {...register("title")} />
      </Field>
      <Field label="Why it matters / definition of done" htmlFor="g-desc">
        <Textarea id="g-desc" rows={2} {...register("description")} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Horizon" htmlFor="g-h">
          <Select id="g-h" {...register("horizon")}>
            {GOAL_HORIZONS.map((h) => (
              <option key={h} value={h}>
                {HORIZON_LABEL[h]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Area" htmlFor="g-area">
          <Select id="g-area" {...register("area")}>
            {LIFE_AREAS.map((a) => (
              <option key={a} value={a}>
                {AREA_META[a].label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Priority" htmlFor="g-pri">
          <Select id="g-pri" {...register("priority")}>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </Select>
        </Field>
        <Field label="Deadline" htmlFor="g-dl">
          <Input id="g-dl" type="date" {...register("deadline", { setValueAs: (v) => (v ? String(v) : null) })} />
        </Field>
      </div>
      <Field label="Parent goal" htmlFor="g-parent" hint="Nest goals so daily work rolls up to lifetime outcomes.">
        <Select id="g-parent" {...register("parentId", { setValueAs: (v) => (v ? String(v) : null) })}>
          <option value="">None (top level)</option>
          {goals.map((g) => (
            <option key={g.id} value={g.id}>
              {HORIZON_LABEL[g.horizon]} · {g.title}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Manual progress (%)" htmlFor="g-prog" hint="Ignored once the goal has milestones or sub-goals — progress is then derived." error={errors.progress?.message}>
        <Input id="g-prog" type="number" min={0} max={100} {...register("progress", { valueAsNumber: true })} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {goal ? "Save" : "Create goal"}
        </Button>
      </div>
    </form>
  );
}
