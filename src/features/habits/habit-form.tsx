import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import { useCreate, useList, useUpdate } from "@/lib/data/hooks";
import { AREA_META } from "@/lib/insights/areas";
import { cn } from "@/lib/cn";
import { LIFE_AREAS, type Habit } from "@/types/domain";

const schema = z.object({
  name: z.string().trim().min(1, "Name the habit").max(80),
  area: z.enum(LIFE_AREAS),
  routine: z.enum(["morning", "evening", "anytime"]),
  schedule: z.array(z.number().int().min(0).max(6)).min(1, "Pick at least one day"),
  targetPerDay: z.number().int().min(1).max(20),
  goalId: z.string().nullable(),
});
type Values = z.infer<typeof schema>;

const DAYS = ["S", "M", "T", "W", "T", "F", "S"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function HabitForm({ habit, onDone }: { habit?: Habit; onDone: () => void }) {
  const goals = useList("goals").filter((g) => g.status === "active");
  const create = useCreate("habits");
  const update = useUpdate("habits");
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: habit?.name ?? "",
      area: habit?.area ?? "habits",
      routine: habit?.routine ?? "anytime",
      schedule: habit?.schedule ?? [0, 1, 2, 3, 4, 5, 6],
      targetPerDay: habit?.targetPerDay ?? 1,
      goalId: habit?.goalId ?? null,
    },
  });

  const onSubmit = async (v: Values) => {
    if (habit) await update.mutateAsync({ id: habit.id, patch: v });
    else await create.mutateAsync({ ...v, archived: false });
    toast({ title: habit ? "Habit updated" : "Habit created", body: v.name });
    onDone();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
      <Field label="Habit" htmlFor="h-name" error={errors.name?.message}>
        <Input id="h-name" autoFocus placeholder="e.g. 15 minutes of CFA flashcards" aria-invalid={!!errors.name} {...register("name")} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Routine" htmlFor="h-routine">
          <Select id="h-routine" {...register("routine")}>
            <option value="morning">Morning</option>
            <option value="evening">Evening</option>
            <option value="anytime">Any time</option>
          </Select>
        </Field>
        <Field label="Area" htmlFor="h-area">
          <Select id="h-area" {...register("area")}>
            {LIFE_AREAS.map((a) => (
              <option key={a} value={a}>
                {AREA_META[a].label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Controller
        control={control}
        name="schedule"
        render={({ field }) => (
          <Field label="Days" error={errors.schedule?.message}>
            <div className="flex gap-1.5" role="group" aria-label="Days of the week">
              {DAYS.map((d, i) => {
                const on = field.value.includes(i);
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={on}
                    aria-label={DAY_NAMES[i]}
                    onClick={() => field.onChange(on ? field.value.filter((x) => x !== i) : [...field.value, i].sort())}
                    className={cn(
                      "size-9 rounded-md border text-xs font-semibold transition-colors",
                      on ? "border-primary bg-primary/15 text-foreground" : "border-border text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </Field>
        )}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Times per day" htmlFor="h-target">
          <Input id="h-target" type="number" min={1} max={20} {...register("targetPerDay", { valueAsNumber: true })} />
        </Field>
        <Field label="Supports goal" htmlFor="h-goal">
          <Select id="h-goal" {...register("goalId", { setValueAs: (v) => (v ? String(v) : null) })}>
            <option value="">None</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {habit ? "Save" : "Create habit"}
        </Button>
      </div>
    </form>
  );
}
