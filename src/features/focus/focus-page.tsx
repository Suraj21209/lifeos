import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Coffee, Pause, Play, RotateCcw, Square, Timer } from "lucide-react";
import { PageHeader } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/controls";
import { EmptyState, Ring } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/input";
import { Stat } from "@/components/charts/chart-kit";
import { toast } from "@/components/ui/toaster";
import { useCreate, useList } from "@/lib/data/hooks";
import { useNow } from "@/hooks/use-now";
import { todayKey } from "@/lib/dates";
import { minutesLabel } from "@/lib/format";
import { AREA_META } from "@/lib/insights/areas";
import { setPrefs, usePrefs } from "@/lib/prefs";
import { LIFE_AREAS, type LifeArea } from "@/types/domain";

/* Timer state lives outside React (and in localStorage) so it survives navigation and reloads. */
interface TimerState {
  phase: "idle" | "work" | "break";
  endsAt: number | null;
  pausedRemainingMs: number | null;
  startedAt: string | null;
  plannedMin: number;
  label: string;
  area: LifeArea;
  taskId: string | null;
  countAsStudy: boolean;
  studyTrack: "cfa" | "technical";
}
const KEY = "lifeos:focus-timer";
const initial: TimerState = {
  phase: "idle",
  endsAt: null,
  pausedRemainingMs: null,
  startedAt: null,
  plannedMin: 25,
  label: "Deep work",
  area: "career",
  taskId: null,
  countAsStudy: false,
  studyTrack: "cfa",
};
let state: TimerState = (() => {
  try {
    return { ...initial, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<TimerState>) };
  } catch {
    return initial;
  }
})();
const subs = new Set<() => void>();
function setTimer(patch: Partial<TimerState>) {
  state = { ...state, ...patch };
  localStorage.setItem(KEY, JSON.stringify(state));
  subs.forEach((s) => s());
}
const useTimer = () =>
  useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => state,
  );

export default function FocusPage() {
  const t = useTimer();
  const now = useNow(500).getTime();
  const prefs = usePrefs();
  const tasks = useList("tasks").filter((x) => x.status !== "done");
  const sessions = useList("focusSessions");
  const createFocus = useCreate("focusSessions");
  const createStudy = useCreate("studySessions");
  const [subject, setSubject] = useState("CFA L1 · ");
  const logging = useRef(false);

  const remainingMs =
    t.phase === "idle" ? t.plannedMin * 60_000 : t.pausedRemainingMs ?? Math.max(0, (t.endsAt ?? now) - now);
  const totalMs = (t.phase === "break" ? prefs.pomodoro.breakMin : t.plannedMin) * 60_000;
  const paused = t.pausedRemainingMs !== null;
  const mm = String(Math.floor(remainingMs / 60_000)).padStart(2, "0");
  const ss = String(Math.floor((remainingMs % 60_000) / 1000)).padStart(2, "0");

  async function logWork(minutes: number) {
    if (logging.current || minutes < 1) return;
    logging.current = true;
    try {
      await createFocus.mutateAsync({
        taskId: t.taskId,
        area: t.area,
        startedAt: t.startedAt ?? new Date().toISOString(),
        minutes,
        label: t.label || "Focus",
      });
      if (t.countAsStudy)
        await createStudy.mutateAsync({ subject: subject.trim() || t.label, track: t.studyTrack, date: todayKey(), minutes, notes: "" });
      toast({ title: `Logged ${minutesLabel(minutes)} of focus`, body: t.countAsStudy ? "Also counted as a study session." : t.label });
    } finally {
      logging.current = false;
    }
  }

  // Phase completion (also catches a timer that finished while you were on another page).
  useEffect(() => {
    if (t.phase === "idle" || paused || !t.endsAt || now < t.endsAt) return;
    if (t.phase === "work") {
      void logWork(t.plannedMin);
      setTimer({ phase: "break", endsAt: Date.now() + prefs.pomodoro.breakMin * 60_000, pausedRemainingMs: null });
      if ("Notification" in window && Notification.permission === "granted") new Notification("Focus block done", { body: "Take a break." });
    } else {
      setTimer({ phase: "idle", endsAt: null, pausedRemainingMs: null, startedAt: null });
      toast({ title: "Break over", body: "Ready for the next block?", tone: "info" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, t.phase, t.endsAt, paused]);

  useEffect(() => {
    document.title = t.phase === "idle" ? "Focus · LIFEOS" : `${mm}:${ss} ${t.phase === "work" ? "Focus" : "Break"} · LIFEOS`;
    return () => {
      document.title = "LIFEOS";
    };
  }, [mm, ss, t.phase]);

  const start = () => {
    if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission();
    setTimer({ phase: "work", endsAt: Date.now() + t.plannedMin * 60_000, pausedRemainingMs: null, startedAt: new Date().toISOString() });
  };
  const pause = () => setTimer({ pausedRemainingMs: remainingMs, endsAt: null });
  const resume = () => setTimer({ endsAt: Date.now() + (t.pausedRemainingMs ?? 0), pausedRemainingMs: null });
  const stopAndLog = async () => {
    const elapsed = Math.floor((totalMs - remainingMs) / 60_000);
    if (t.phase === "work") await logWork(elapsed);
    setTimer({ phase: "idle", endsAt: null, pausedRemainingMs: null, startedAt: null });
    if (t.phase === "work" && elapsed < 1) toast({ title: "Under a minute, so nothing logged", tone: "info" });
  };

  const today = todayKey();
  const todays = sessions.filter((s) => s.startedAt.slice(0, 10) === today).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const todayMin = todays.reduce((a, s) => a + s.minutes, 0);
  const running = t.phase !== "idle";

  return (
    <>
      <PageHeader title="Focus" description="Pomodoro-style blocks. Completed blocks are logged and count toward your daily score." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_360px]">
        <Card className="surface-glow flex flex-col items-center px-6 py-10">
          <p className="mb-6 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {t.phase === "idle" ? "Ready" : t.phase === "work" ? (paused ? "Paused" : "Focusing") : "Break"}
          </p>
          <Ring value={running ? (remainingMs / totalMs) * 100 : 100} size={260} stroke={10} color={t.phase === "break" ? "var(--status-good)" : "var(--primary)"}>
            <div>
              <p className="font-mono text-6xl font-medium tracking-tight tabular" aria-live="off">
                {mm}:{ss}
              </p>
              <p className="mt-1 max-w-44 truncate text-xs text-muted-foreground">{t.phase === "break" ? "Step away from the screen" : t.label}</p>
            </div>
          </Ring>
          <div className="mt-8 flex gap-2">
            {!running && (
              <Button size="lg" onClick={start}>
                <Play /> Start {t.plannedMin} min
              </Button>
            )}
            {running && !paused && (
              <Button size="lg" variant="secondary" onClick={pause}>
                <Pause /> Pause
              </Button>
            )}
            {running && paused && (
              <Button size="lg" onClick={resume}>
                <Play /> Resume
              </Button>
            )}
            {running && (
              <Button size="lg" variant="outline" onClick={() => void stopAndLog()}>
                {t.phase === "work" ? <Square /> : <RotateCcw />} {t.phase === "work" ? "Stop & log" : "Skip break"}
              </Button>
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader icon={<Timer />} title="Session" description={running ? "Locked while running" : "Set up the next block"} />
            <CardContent>
              <fieldset disabled={running} className="grid gap-3 disabled:opacity-60">
                <Field label="What are you working on?" htmlFor="f-label">
                  <Input id="f-label" value={t.label} maxLength={80} onChange={(e) => setTimer({ label: e.target.value })} />
                </Field>
                <Field label="Task (optional)" htmlFor="f-task">
                  <Select
                    id="f-task"
                    value={t.taskId ?? ""}
                    onChange={(e) => {
                      const task = tasks.find((x) => x.id === e.target.value);
                      setTimer({ taskId: task?.id ?? null, ...(task ? { label: task.title, area: task.area } : {}) });
                    }}
                  >
                    <option value="">No task</option>
                    {tasks.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.title}
                      </option>
                    ))}
                  </Select>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Area" htmlFor="f-area">
                    <Select id="f-area" value={t.area} onChange={(e) => setTimer({ area: e.target.value as LifeArea })}>
                      {LIFE_AREAS.map((a) => (
                        <option key={a} value={a}>
                          {AREA_META[a].label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Length" htmlFor="f-len">
                    <Select id="f-len" value={t.plannedMin} onChange={(e) => setTimer({ plannedMin: Number(e.target.value) })}>
                      {[15, 25, 45, 50, 60, 90].map((m) => (
                        <option key={m} value={m}>
                          {m} min
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={t.countAsStudy} onCheckedChange={(v) => setTimer({ countAsStudy: v === true, ...(v === true ? { area: "learning" as const } : {}) })} />
                  Also log as a study session
                </label>
                {t.countAsStudy && (
                  <div className="grid grid-cols-[110px_1fr] gap-2">
                    <Select value={t.studyTrack} onChange={(e) => setTimer({ studyTrack: e.target.value as "cfa" | "technical" })} aria-label="Study track">
                      <option value="cfa">CFA</option>
                      <option value="technical">Technical</option>
                    </Select>
                    <Input value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Study subject" placeholder="Subject" maxLength={80} />
                  </div>
                )}
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Coffee className="size-3.5" /> Break
                  <Select
                    className="h-7 w-24 text-xs"
                    value={prefs.pomodoro.breakMin}
                    onChange={(e) => setPrefs((p) => ({ pomodoro: { ...p.pomodoro, breakMin: Number(e.target.value) } }))}
                    aria-label="Break length"
                  >
                    {[5, 10, 15].map((m) => (
                      <option key={m} value={m}>
                        {m} min
                      </option>
                    ))}
                  </Select>
                </div>
              </fieldset>
            </CardContent>
          </Card>
          <Card>
            <CardHeader title="Today" description={`${todays.length} session${todays.length === 1 ? "" : "s"}`} />
            <CardContent>
              <div className="mb-3 grid grid-cols-2 gap-3">
                <Stat label="Focused" value={minutesLabel(todayMin)} />
                <Stat label="Daily target" value={minutesLabel(prefs.focusTargetMin)} sub="change in Settings" />
              </div>
              {todays.length === 0 ? (
                <EmptyState icon={<Timer />} title="No sessions yet today" />
              ) : (
                <ul className="space-y-1.5 text-sm">
                  {todays.slice(0, 6).map((s) => (
                    <li key={s.id} className="flex items-center gap-2">
                      <span className="size-1.5 rounded-full" style={{ background: AREA_META[s.area].color }} />
                      <span className="min-w-0 flex-1 truncate">{s.label}</span>
                      <span className="text-xs text-muted-foreground tabular">
                        {new Date(s.startedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} · {s.minutes}m
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
