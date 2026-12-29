import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CircleCheck, Clock, Repeat, Timer, UserRound } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ErrorNotice, Skeleton } from "@/components/ui/feedback";
import { useSnapshot } from "@/lib/data/use-snapshot";
import { useWorkspace } from "@/lib/data/hooks";
import { useNow } from "@/hooks/use-now";
import { greetingFor } from "@/lib/dates";
import { minutesLabel } from "@/lib/format";
import { usePrefs } from "@/lib/prefs";
import { missingProfileFields } from "@/lib/profile";
import { buildBriefing } from "@/lib/insights/briefing";
import { doneOn, isScheduled } from "@/lib/insights/habits";
import { dailyScore } from "@/lib/insights/score";
import type { Snapshot } from "@/lib/insights/snapshot";
import { todaysTasks } from "@/lib/insights/tasks";
import {
  BriefingCard,
  CalendarCard,
  FinanceCard,
  GoalsCard,
  HabitsCard,
  HealthCard,
  LearningCard,
  PrioritiesCard,
  ScoreCard,
} from "./widgets";

function Hero({ snapshot }: { snapshot: Snapshot }) {
  const now = useNow(1000);
  const ws = useWorkspace();
  const tz = snapshot.profile?.timezone || "Asia/Kolkata";
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: tz }).format(now));
  const name = snapshot.profile?.displayName;
  const dateStr = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: tz }).format(now);
  const timeStr = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: tz }).format(now);

  const { data, today } = snapshot;
  const open = todaysTasks(data.tasks, today).filter((t) => t.status !== "done").length;
  const habitsLeft = data.habits.filter((h) => !h.archived && isScheduled(h, today) && !doneOn(h, data.habitLogs, today)).length;
  const focus = data.focusSessions.filter((f) => f.startedAt.slice(0, 10) === today).reduce((a, f) => a + f.minutes, 0);
  const missing = ws === "personal" ? missingProfileFields(snapshot.profile) : [];

  const chips = [
    { icon: CircleCheck, text: `${open} task${open === 1 ? "" : "s"} open today` },
    { icon: Repeat, text: `${habitsLeft} habit${habitsLeft === 1 ? "" : "s"} to go` },
    { icon: Timer, text: `${minutesLabel(focus)} focused` },
  ];

  return (
    <Card className="relative overflow-hidden p-6 md:p-7">
      <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-primary/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 right-40 size-64 rounded-full bg-series-1/10 blur-3xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">{dateStr}</p>
          <h1 className="mt-2 text-[28px] font-semibold leading-tight tracking-[-0.03em] md:text-[32px]">
            {greetingFor(hour)}
            {name ? `, ${name}` : ""}.
          </h1>
          <div className="mt-4 flex flex-wrap gap-2">
            {chips.map((c) => (
              <span key={c.text} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/40 px-3 py-1 text-xs text-muted-foreground">
                <c.icon className="size-3.5" /> {c.text}
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <div className="flex items-center gap-2 font-mono text-2xl font-medium tracking-tight tabular text-foreground/90">
            <Clock className="size-4 text-muted-foreground" />
            {timeStr}
          </div>
          <p className="text-[11px] text-subtle-foreground">{tz.replace("_", " ")}</p>
          <Button asChild size="sm" variant="secondary">
            <Link to="/focus">
              <Timer /> Start a focus session
            </Link>
          </Button>
        </div>
      </div>
      {missing.length > 0 && (
        <Link
          to="/settings"
          className="relative mt-5 flex items-center gap-2 rounded-lg border border-dashed border-border-strong px-3 py-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <UserRound className="size-3.5" />
          Finish your profile for better plans. Missing: {missing.join(", ")}.
          <ArrowRight className="ml-auto size-3.5" />
        </Link>
      )}
    </Card>
  );
}

export default function DashboardPage() {
  const { snapshot, isLoading, error } = useSnapshot();
  const prefs = usePrefs();
  const score = useMemo(() => dailyScore(snapshot, prefs.scoreWeights, prefs.focusTargetMin), [snapshot, prefs.scoreWeights, prefs.focusTargetMin]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const briefing = useMemo(() => buildBriefing(snapshot), [snapshot]);

  if (error) return <ErrorNotice error={error} />;
  if (isLoading)
    return (
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Skeleton className="h-44 xl:col-span-8" />
        <Skeleton className="h-44 xl:col-span-4" />
        <Skeleton className="h-80 xl:col-span-5" />
        <Skeleton className="h-80 xl:col-span-4" />
        <Skeleton className="h-80 xl:col-span-3" />
      </div>
    );

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12 [&>div]:min-w-0 [&>div>*]:h-full">
      <div className="md:col-span-2 xl:col-span-8">
        <Hero snapshot={snapshot} />
      </div>
      <div className="md:col-span-2 xl:col-span-4">
        <ScoreCard score={score} />
      </div>

      <div className="md:col-span-2 xl:col-span-5">
        <PrioritiesCard snapshot={snapshot} />
      </div>
      <div className="xl:col-span-4">
        <BriefingCard items={briefing} />
      </div>
      <div className="xl:col-span-3">
        <CalendarCard snapshot={snapshot} />
      </div>

      <div className="xl:col-span-4">
        <HabitsCard snapshot={snapshot} />
      </div>
      <div className="xl:col-span-4">
        <GoalsCard snapshot={snapshot} />
      </div>
      <div className="md:col-span-2 xl:col-span-4">
        <LearningCard snapshot={snapshot} />
      </div>

      <div className="xl:col-span-6">
        <FinanceCard snapshot={snapshot} />
      </div>
      <div className="xl:col-span-6">
        <HealthCard snapshot={snapshot} />
      </div>
    </div>
  );
}
