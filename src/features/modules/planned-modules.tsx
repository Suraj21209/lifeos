import { Link } from "react-router-dom";
import { CalendarClock, ChartLine, Clock, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { openQuickAdd } from "@/components/layout/quick-add";
import { useSnapshot } from "@/lib/data/use-snapshot";
import { fromMinutes, toMinutes } from "@/lib/dates";
import { minutesLabel } from "@/lib/format";
import { AREA_META } from "@/lib/insights/areas";
import { ModuleHeader, Roadmap } from "./module-kit";

/* ───────────────────────── Planner ───────────────────────── */

export function PlannerPage() {
  const { snapshot } = useSnapshot();
  const { profile, data, today } = snapshot;
  const blocked = data.tasks
    .filter((t) => t.dueDate === today && t.scheduledStart && t.status !== "done")
    .sort((a, b) => a.scheduledStart!.localeCompare(b.scheduledStart!));
  const unscheduled = data.tasks.filter((t) => t.dueDate && t.dueDate <= today && !t.scheduledStart && t.status !== "done");
  const work = profile?.workHours;
  const anchors = [
    profile?.wakeTime && { at: profile.wakeTime, label: "Wake" },
    work && { at: work.start, label: "Work starts" },
    work && { at: work.end, label: "Work ends" },
    profile?.sleepTime && { at: profile.sleepTime, label: "Bedtime" },
  ].filter(Boolean) as { at: string; label: string }[];
  const timeline = [
    ...anchors.map((a) => ({ kind: "anchor" as const, at: a.at, label: a.label, id: a.label })),
    ...blocked.map((t) => ({ kind: "task" as const, at: t.scheduledStart!, label: t.title, id: t.id, task: t })),
  ].sort((a, b) => toMinutes(a.at) - toMinutes(b.at));
  const unscheduledMin = unscheduled.reduce((a, t) => a + (t.estimateMin ?? 30), 0);

  return (
    <>
      <ModuleHeader description="Combines work, tasks, study, fitness, meals, habits and rest into a realistic day you can accept, edit and review." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader icon={<Clock />} title="Today's time blocks" description="Tasks you've given a time, placed around your day's anchors" />
          <CardContent>
            {timeline.length === 0 ? (
              <EmptyState
                icon={<CalendarClock />}
                title="No time blocks today"
                body="Give a task a time block when you create or edit it, and add wake, work and bedtime in Settings."
                action={
                  <Button size="sm" onClick={() => openQuickAdd("task")}>
                    New task
                  </Button>
                }
              />
            ) : (
              <ol className="relative ml-2 border-l border-border">
                {timeline.map((item) => (
                  <li key={item.id} className="relative pb-4 pl-5 last:pb-0">
                    <span
                      className="absolute -left-[5px] top-1.5 size-2.5 rounded-full ring-4 ring-card"
                      style={{ background: item.kind === "task" ? AREA_META[item.task.area].color : "var(--chart-axis)" }}
                    />
                    <p className="text-[11px] font-medium text-muted-foreground tabular">
                      {item.at}
                      {item.kind === "task" && item.task.estimateMin && ` – ${fromMinutes(toMinutes(item.at) + item.task.estimateMin)}`}
                    </p>
                    <p className={item.kind === "task" ? "text-sm font-medium" : "text-sm text-muted-foreground"}>{item.label}</p>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Still unscheduled" description={`${unscheduled.length} tasks · about ${minutesLabel(unscheduledMin)} estimated`} />
          <CardContent>
            <ul className="space-y-1.5 text-sm">
              {unscheduled.slice(0, 8).map((t) => (
                <li key={t.id} className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full" style={{ background: AREA_META[t.area].color }} />
                  <span className="min-w-0 flex-1 truncate">{t.title}</span>
                  <span className="text-xs text-muted-foreground">{t.estimateMin ? minutesLabel(t.estimateMin) : "—"}</span>
                </li>
              ))}
              {unscheduled.length === 0 && <li className="text-xs text-muted-foreground">Everything due is time-blocked.</li>}
            </ul>
          </CardContent>
        </Card>
      </div>
      <div className="mt-4">
        <Roadmap
          items={[
            { label: "Time blocks on tasks", done: true },
            { label: "Day anchors from profile (wake, work, bed)", done: true },
            { label: "Generate a suggested schedule each morning", done: false },
            { label: "Capacity check to prevent overloading", done: false },
            { label: "Accept, edit and drag activities", done: false },
            { label: "Reschedule incomplete tasks", done: false },
            { label: "End-of-day review", done: false },
            { label: "Weekly planning", done: false },
          ]}
          note="The generator will be deterministic first (fits tasks into free time by priority, estimate and energy), with the AI assistant as an optional layer on top."
        />
      </div>
    </>
  );
}

/* ───────────────────────── Assistant ───────────────────────── */

export function AssistantPage() {
  return (
    <>
      <ModuleHeader description="An assistant that reads your LIFEOS data through secure backend functions and says plainly which statements come from data and which are assumptions." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="surface-glow lg:col-span-2">
          <CardHeader icon={<Sparkles />} title="Not connected yet" description="No AI provider is configured, so there is no chat here yet" />
          <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              The assistant will run through a Supabase Edge Function that holds the Claude API key server-side. The browser never sees the key. The
              function receives only the data needed for each question, scoped to the signed-in user by row-level security.
            </p>
            <p>
              Until then, the <Link to="/" className="text-foreground underline-offset-2 hover:underline">dashboard briefing</Link> gives a rule-based summary built
              only from stored facts.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader icon={<ShieldCheck />} title="Ground rules it will follow" />
          <CardContent>
            <ul className="space-y-2 text-[13px] text-muted-foreground">
              <li className="flex gap-2"><Lock className="mt-0.5 size-3.5 shrink-0" /> Labels every claim as stored data or assumption</li>
              <li className="flex gap-2"><Lock className="mt-0.5 size-3.5 shrink-0" /> Never invents metrics you haven't recorded</li>
              <li className="flex gap-2"><Lock className="mt-0.5 size-3.5 shrink-0" /> Never says an action happened unless it was saved</li>
              <li className="flex gap-2"><Lock className="mt-0.5 size-3.5 shrink-0" /> Proposes changes; you confirm before anything is written</li>
            </ul>
          </CardContent>
        </Card>
      </div>
      <div className="mt-4">
        <Roadmap
          items={[
            { label: "Fact-based briefing engine (rules)", done: true },
            { label: "Edge Function proxy with server-side key", done: false },
            { label: "Daily schedule suggestions", done: false },
            { label: "Neglected-goal and productivity analysis", done: false },
            { label: "Spending analysis", done: false },
            { label: "Weekly summary & monthly review", done: false },
          ]}
        />
      </div>
    </>
  );
}

/* ───────────────────────── Analytics ───────────────────────── */

export function AnalyticsPage() {
  return (
    <>
      <ModuleHeader description="Long-range trends across goals, habits, learning, fitness, money and career, with weekly and monthly comparisons." />
      <Card className="p-8">
        <EmptyState
          icon={<ChartLine />}
          title="Analytics arrive in Phase 4"
          body="Each module already records the data these charts will use. You can already choose what counts toward your daily score."
          action={
            <Button asChild size="sm" variant="secondary">
              <Link to="/settings#score">Customise score weights</Link>
            </Button>
          }
        />
      </Card>
      <div className="mt-4">
        <Roadmap
          items={[
            { label: "Customisable score weights", done: true },
            { label: "Overall progress score trend", done: false },
            { label: "Goal completion %", done: false },
            { label: "Habit consistency heatmap", done: false },
            { label: "Learning hours trend", done: false },
            { label: "Fitness progression", done: false },
            { label: "Monthly income & expenditure", done: false },
            { label: "Savings progression", done: false },
            { label: "Week-over-week & month-over-month", done: false },
          ]}
        />
      </div>
    </>
  );
}
