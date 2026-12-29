import { format } from "date-fns";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Bed,
  BookOpen,
  Briefcase,
  CalendarHeart,
  Droplet,
  Dumbbell,
  Gift,
  Layers,
  MapPin,
  Plane,
  Repeat,
  Send,
  Utensils,
  Wallet,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/controls";
import { EmptyState } from "@/components/ui/feedback";
import { ChartTable, ChartTooltip, Stat, axisProps, gridProps } from "@/components/charts/chart-kit";
import { useProfile } from "@/lib/data/hooks";
import { useSnapshot } from "@/lib/data/use-snapshot";
import { daysBetween, formatDay, lastNDays, parseDay, shiftDay, weekStart } from "@/lib/dates";
import { minutesLabel, money } from "@/lib/format";
import { goalProgress } from "@/lib/insights/goals";
import { monthSummary } from "@/lib/insights/finance";
import type { MealSlot } from "@/types/domain";
import { ModuleHeader, Roadmap } from "./module-kit";

const Unknown = () => <span className="text-subtle-foreground">Not set</span>;

/* ───────────────────────── Career ───────────────────────── */

export function CareerPage() {
  const { snapshot } = useSnapshot();
  const { data: profile } = useProfile();
  const { skills, jobApplications, goals } = snapshot.data;
  const careerGoals = goals.filter((g) => g.area === "career" && g.status === "active");
  const gaps = [...skills].sort((a, b) => b.target - b.level - (a.target - a.level));
  const STAGE: Record<string, "default" | "accent" | "good" | "critical" | "outline"> = {
    researching: "outline",
    applied: "accent",
    interviewing: "accent",
    offer: "good",
    rejected: "critical",
    withdrawn: "default",
  };

  return (
    <>
      <ModuleHeader description="Employment profile, skills matrix, applications and the gap between where you are and where you're aiming." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader icon={<Briefcase />} title="Current role" />
          <CardContent className="space-y-3 text-sm">
            <Stat label="Role" value={profile?.occupation ?? <Unknown />} />
            <Stat label="Employer" value={profile?.employer ?? <Unknown />} />
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline">
                <MapPin /> {profile?.location || "Location not set"}
              </Badge>
              {profile?.careerTargets.map((c) => (
                <Badge key={c} variant="accent">
                  <Send /> Target: {c}
                </Badge>
              ))}
            </div>
            <div>
              <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">Interests</p>
              <div className="flex flex-wrap gap-1">
                {profile?.interests.map((i) => (
                  <Badge key={i}>{i}</Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader icon={<Layers />} title="Skills matrix" description="Current level vs target (1–5), largest gaps first" />
          <CardContent>
            {skills.length === 0 ? (
              <EmptyState icon={<Layers />} title="No skills rated yet" body={`From your profile: ${profile?.skills.join(", ") || "none listed"}. Rating them arrives with Career editing.`} />
            ) : (
              <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {gaps.map((s) => (
                  <li key={s.id}>
                    <div className="mb-1 flex items-baseline justify-between text-[13px]">
                      <span>{s.name}</span>
                      <span className="text-xs text-muted-foreground tabular">
                        {s.level} → {s.target}
                        {s.target > s.level && <span className="ml-1.5 text-warning">gap {s.target - s.level}</span>}
                      </span>
                    </div>
                    <div className="flex gap-1" aria-label={`${s.name}: level ${s.level} of 5, target ${s.target}`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <span
                          key={n}
                          className="h-1.5 flex-1 rounded-full"
                          style={{ background: n <= s.level ? "var(--series-1)" : n <= s.target ? "color-mix(in oklab, var(--series-1) 30%, transparent)" : "var(--muted)" }}
                        />
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader icon={<Send />} title="Applications" description={`${jobApplications.length} tracked`} />
          <CardContent>
            {jobApplications.length === 0 ? (
              <EmptyState icon={<Send />} title="No applications tracked" />
            ) : (
              <ul className="divide-y divide-border">
                {jobApplications.map((a) => (
                  <li key={a.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{a.role}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {a.company} · {a.country}
                        {a.appliedOn && ` · applied ${formatDay(a.appliedOn)}`}
                      </p>
                    </div>
                    <Badge variant={STAGE[a.stage]}>{a.stage}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader title="Career goals" />
          <CardContent>
            <ul className="space-y-3">
              {careerGoals.map((g) => (
                <li key={g.id}>
                  <p className="mb-1 text-[13px]">{g.title}</p>
                  <Progress value={goalProgress(g, goals)} tone="series-1" />
                </li>
              ))}
              {careerGoals.length === 0 && <p className="text-xs text-muted-foreground">No active career goals.</p>}
            </ul>
          </CardContent>
        </Card>
      </div>
      <div className="mt-4">
        <Roadmap
          items={[
            { label: "Employment profile", done: true },
            { label: "Skills matrix (read)", done: true },
            { label: "Application pipeline (read)", done: true },
            { label: "Career goals & roadmap via Goals", done: true },
            { label: "Edit skills, applications, certifications", done: false },
            { label: "Project portfolio", done: false },
            { label: "Interview preparation tracker", done: false },
            { label: "Salary progression (you enter it)", done: false },
            { label: "Target companies & countries board", done: false },
            { label: "Gap analysis against job descriptions", done: false },
          ]}
        />
      </div>
    </>
  );
}

/* ───────────────────────── Learning ───────────────────────── */

export function LearningPage() {
  const { snapshot } = useSnapshot();
  const { studySessions, cfaTopics } = snapshot.data;
  const target = snapshot.profile?.cfaWeeklyHours ?? null;
  const weeks = Array.from({ length: 8 }, (_, i) => weekStart(shiftDay(snapshot.today, -7 * (7 - i))));
  const rows = weeks.map((w) => {
    const end = shiftDay(w, 6);
    const mins = studySessions.filter((s) => s.date >= w && s.date <= end && s.track === "cfa").reduce((a, s) => a + s.minutes, 0);
    return { week: w, label: format(parseDay(w), "d MMM"), hours: Math.round((mins / 60) * 10) / 10 };
  });
  const recent = [...studySessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  const total = studySessions.filter((s) => s.track === "cfa").reduce((a, s) => a + s.minutes, 0);

  return (
    <>
      <ModuleHeader description="CFA Level 1 preparation and technical learning, measured in hours and topic coverage." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader icon={<BookOpen />} title="CFA study hours per week" description={target ? `Target ${target}h/week` : "No weekly target set. Add one in Settings."} />
          <CardContent>
            {rows.every((r) => r.hours === 0) ? (
              <EmptyState icon={<BookOpen />} title="No CFA sessions logged" body="Use the Focus timer with “Also log as a study session”." />
            ) : (
              <div className="h-56" role="img" aria-label="CFA study hours per week, last 8 weeks">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rows} margin={{ top: 12, right: 64, left: 0, bottom: 0 }}>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="label" {...axisProps} />
                    <YAxis {...axisProps} width={40} />
                    <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.5 }} content={<ChartTooltip format={(v) => `${v}h`} labelFormat={(l) => `Week of ${l}`} />} />
                    {target && (
                      <ReferenceLine y={target} stroke="var(--chart-ink)" strokeDasharray="6 4" strokeWidth={1.5} label={{ value: `target ${target}h`, position: "right", fill: "var(--chart-ink)", fontSize: 10 }} />
                    )}
                    <Bar isAnimationActive={false} dataKey="hours" name="CFA hours" fill="var(--series-7)" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  </BarChart>
                </ResponsiveContainer>
                <ChartTable caption="CFA hours per week" columns={["Week of", "Hours"]} rows={rows.map((r) => [r.week, r.hours])} />
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Recent sessions" description={`${minutesLabel(total)} of CFA logged in total`} />
          <CardContent>
            {recent.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nothing logged yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {recent.map((s) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full" style={{ background: s.track === "cfa" ? "var(--series-7)" : "var(--series-1)" }} />
                    <span className="min-w-0 flex-1 truncate">{s.subject}</span>
                    <span className="text-xs text-muted-foreground tabular">
                      {formatDay(s.date)} · {s.minutes}m
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-5">
          <CardHeader title="CFA Level 1 topics" description="Exam weights as published by CFA Institute; check them against your exam window's curriculum" />
          <CardContent>
            {cfaTopics.length === 0 ? (
              <EmptyState icon={<BookOpen />} title="Topics not set up" body="Re-run onboarding with the CFA starter, or add topics when Learning editing ships." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-[11px] uppercase tracking-wider text-subtle-foreground">
                      <th className="py-2 pr-4 font-semibold">Topic</th>
                      <th className="py-2 pr-4 font-semibold">Weight</th>
                      <th className="w-1/3 py-2 pr-4 font-semibold">Progress</th>
                      <th className="py-2 pr-4 font-semibold">Last review</th>
                      <th className="py-2 font-semibold">Confidence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cfaTopics.map((t) => (
                      <tr key={t.id} className="border-b border-border last:border-0">
                        <td className="py-2.5 pr-4">{t.name}</td>
                        <td className="py-2.5 pr-4 text-muted-foreground tabular">{t.weightPct}</td>
                        <td className="py-2.5 pr-4">
                          <div className="flex items-center gap-2">
                            <Progress value={t.progress} tone="series-7" className="flex-1" />
                            <span className="w-9 text-right text-xs tabular text-muted-foreground">{t.progress}%</span>
                          </div>
                        </td>
                        <td className="py-2.5 pr-4 text-xs text-muted-foreground">{t.lastReviewed ? formatDay(t.lastReviewed) : "—"}</td>
                        <td className="py-2.5 text-xs text-muted-foreground">{t.confidence ? `${t.confidence}/5` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      <div className="mt-4">
        <Roadmap
          items={[
            { label: "Weekly study-hour target", done: true },
            { label: "Study sessions (via Focus timer)", done: true },
            { label: "Topic-wise progress (read)", done: true },
            { label: "Edit topic progress & confidence", done: false },
            { label: "Study calendar", done: false },
            { label: "Notes & revision tracker", done: false },
            { label: "Mock exams & quiz scores", done: false },
            { label: "Spaced repetition queue", done: false },
            { label: "Technical learning roadmap", done: false },
          ]}
        />
      </div>
    </>
  );
}

/* ───────────────────────── Finance ───────────────────────── */

export function FinancePage() {
  const { snapshot } = useSnapshot();
  const { transactions } = snapshot.data;
  const months = [2, 1, 0].map((back) => {
    const d = parseDay(`${snapshot.today.slice(0, 7)}-01`);
    d.setMonth(d.getMonth() - back);
    return format(d, "yyyy-MM");
  });
  const summaries = months.map((m) => monthSummary(transactions, m));
  const rows = summaries.map((s) => ({ month: s.month, label: format(parseDay(`${s.month}-01`), "MMM"), Income: s.income, Spending: s.spending }));
  const cur = summaries[2]!;
  const recurring = transactions.filter((t) => t.recurring && t.kind === "expense" && t.date.startsWith(cur.month));
  const recurringTotal = recurring.reduce((a, t) => a + t.amount, 0);

  return (
    <>
      <ModuleHeader description="Income, spending, budgets and savings in INR. LIFEOS never asks for bank passwords or card numbers." />
      {transactions.length === 0 ? (
        <Card className="p-8">
          <EmptyState icon={<Wallet />} title="No transactions yet" body="Manual entry and CSV statement import arrive in Phase 3." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-3">
            <CardContent className="grid grid-cols-2 gap-4 pt-5 md:grid-cols-4">
              <Stat label="Income this month" value={money(cur.income)} />
              <Stat label="Spending" value={money(cur.spending)} />
              <Stat label="Invested" value={money(cur.invested)} />
              <Stat label="Savings rate" value={cur.savingsRate == null ? "—" : `${cur.savingsRate}%`} sub="(income − spending) ÷ income" />
            </CardContent>
          </Card>
          <Card className="lg:col-span-2">
            <CardHeader title="Income vs spending" description="Last 3 months (investments excluded from spending)" />
            <CardContent>
              <div className="h-60" role="img" aria-label="Income and spending, last three months">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rows} margin={{ top: 8, right: 8, left: 8, bottom: 0 }} barGap={2}>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="label" {...axisProps} />
                    <YAxis {...axisProps} width={56} tickFormatter={(v: number) => money(v, { compact: true })} />
                    <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.5 }} content={<ChartTooltip format={(v) => money(v)} />} />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} formatter={(value: string) => <span style={{ color: "var(--chart-ink)" }}>{value}</span>} />
                    <Bar isAnimationActive={false} dataKey="Income" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={24} />
                    <Bar isAnimationActive={false} dataKey="Spending" fill="var(--series-2)" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  </BarChart>
                </ResponsiveContainer>
                <ChartTable caption="Income and spending by month" columns={["Month", "Income", "Spending"]} rows={rows.map((r) => [r.month, r.Income, r.Spending])} />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader title="Where it went" description={format(parseDay(`${cur.month}-01`), "MMMM")} />
            <CardContent>
              <ul className="space-y-2.5">
                {cur.byCategory.map((c) => (
                  <li key={c.category}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span>{c.category}</span>
                      <span className="text-muted-foreground tabular">{money(c.amount)}</span>
                    </div>
                    <Progress value={(c.amount / (cur.byCategory[0]?.amount || 1)) * 100} tone="series-3" />
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
          <Card className="lg:col-span-3">
            <CardHeader icon={<Repeat />} title="Recurring payments" description={`${money(recurringTotal)} this month`} />
            <CardContent>
              <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
                {recurring.map((t) => (
                  <li key={t.id} className="flex justify-between text-sm">
                    <span className="truncate">
                      {t.category} <span className="text-xs text-muted-foreground">· {t.note}</span>
                    </span>
                    <span className="tabular text-muted-foreground">{money(t.amount)}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}
      <div className="mt-4">
        <Roadmap
          items={[
            { label: "Monthly income & spending summary", done: true },
            { label: "Budgets vs actuals", done: true },
            { label: "Spending by category", done: true },
            { label: "Recurring payments view", done: true },
            { label: "Add & edit transactions", done: false },
            { label: "CSV statement import", done: false },
            { label: "Savings targets & emergency fund", done: false },
            { label: "Net worth & investments", done: false },
            { label: "Subscription manager", done: false },
            { label: "Financial goals linked to Goals", done: false },
          ]}
        />
      </div>
    </>
  );
}

/* ───────────────────────── Fitness ───────────────────────── */

export function FitnessPage() {
  const { snapshot } = useSnapshot();
  const { workouts, bodyMetrics } = snapshot.data;
  const days = lastNDays(14, shiftDay(snapshot.today, -1));
  const sleep = days.map((d) => ({ day: d, label: format(parseDay(d), "d MMM"), sleep: bodyMetrics.find((m) => m.date === d)?.sleepHours ?? null }));
  const recent = [...workouts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  const weight = bodyMetrics.filter((m) => m.weightKg != null);
  const fourWeeks = workouts.filter((w) => daysBetween(w.date, snapshot.today) < 28);

  return (
    <>
      <ModuleHeader description="Workouts, activity, sleep and recovery." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-3">
          <CardContent className="grid grid-cols-2 gap-4 pt-5 md:grid-cols-4">
            <Stat label="Workouts · 28 days" value={fourWeeks.length} sub={`${minutesLabel(fourWeeks.reduce((a, w) => a + w.minutes, 0))} total`} />
            <Stat label="Strength sessions" value={fourWeeks.filter((w) => w.type === "strength").length} sub="last 28 days" />
            <Stat label="Weight" value={weight.length ? `${weight.at(-1)!.weightKg} kg` : snapshot.profile?.weightKg ? `${snapshot.profile.weightKg} kg` : "—"} sub={weight.length || snapshot.profile?.weightKg ? undefined : "not recorded"} />
            <Stat label="Fitness level" value={snapshot.profile?.fitnessLevel ?? "—"} sub={snapshot.profile?.fitnessLevel ? undefined : "not recorded"} />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader icon={<Bed />} title="Sleep" description="Hours per night, last 14 nights" />
          <CardContent>
            {sleep.every((s) => s.sleep == null) ? (
              <EmptyState icon={<Bed />} title="No sleep logged" />
            ) : (
              <div className="h-56" role="img" aria-label="Sleep hours per night">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sleep} margin={{ top: 12, right: 28, left: 0, bottom: 0 }}>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="label" {...axisProps} interval={2} />
                    <YAxis {...axisProps} width={40} domain={[4, 10]} />
                    <Tooltip cursor={{ stroke: "var(--chart-axis)" }} content={<ChartTooltip format={(v) => `${v}h`} />} />
                    <ReferenceLine y={7} stroke="var(--chart-ink)" strokeDasharray="6 4" strokeWidth={1.5} label={{ value: "7h", position: "right", fill: "var(--chart-ink)", fontSize: 10 }} />
                    <Line isAnimationActive={false} type="monotone" dataKey="sleep" name="Sleep" stroke="var(--series-1)" strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: "var(--chart-surface)", strokeWidth: 2 }} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
                <ChartTable caption="Sleep hours" columns={["Night", "Hours"]} rows={sleep.map((s) => [s.day, s.sleep ?? "not logged"])} />
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader icon={<Dumbbell />} title="Recent workouts" />
          <CardContent>
            {recent.length === 0 ? (
              <p className="text-xs text-muted-foreground">No workouts logged.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {recent.map((w) => (
                  <li key={w.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{w.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDay(w.date, "EEE d MMM")} · {w.minutes}m
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
      <div className="mt-4">
        <Roadmap
          items={[
            { label: "Workout history (read)", done: true },
            { label: "Sleep tracking chart", done: true },
            { label: "Steps on dashboard", done: true },
            { label: "Log workouts, weight & sleep", done: false },
            { label: "Workout planner & exercise library", done: false },
            { label: "Fitness goals linked to Goals", done: false },
            { label: "Recovery tracking", done: false },
            { label: "Health data import", done: false },
          ]}
        />
      </div>
    </>
  );
}

/* ───────────────────────── Nutrition ───────────────────────── */

export function NutritionPage() {
  const { snapshot } = useSnapshot();
  const todayMeals = snapshot.data.meals.filter((m) => m.date === snapshot.today);
  const water = snapshot.data.waterLogs.filter((w) => w.date === snapshot.today).reduce((a, w) => a + w.ml, 0);
  const totals = todayMeals.reduce((a, m) => ({ kcal: a.kcal + m.calories, p: a.p + m.proteinG, c: a.c + m.carbsG, f: a.f + m.fatG }), { kcal: 0, p: 0, c: 0, f: 0 });
  const SLOTS: MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];

  return (
    <>
      <ModuleHeader description="Meals, macros and water. Targets come from you. LIFEOS doesn't prescribe a diet." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-3">
          <CardContent className="grid grid-cols-2 gap-4 pt-5 md:grid-cols-5">
            <Stat label="Calories today" value={totals.kcal.toLocaleString("en-IN")} />
            <Stat label="Protein" value={`${totals.p}g`} />
            <Stat label="Carbs" value={`${totals.c}g`} />
            <Stat label="Fat" value={`${totals.f}g`} />
            <Stat label="Water" value={`${(water / 1000).toFixed(2)} L`} />
          </CardContent>
        </Card>
        {SLOTS.map((slot) => {
          const meals = todayMeals.filter((m) => m.slot === slot);
          return (
            <Card key={slot}>
              <CardHeader icon={<Utensils />} title={slot[0]!.toUpperCase() + slot.slice(1)} description={meals.length ? `${meals.reduce((a, m) => a + m.calories, 0)} kcal` : "Nothing logged"} />
              <CardContent>
                {meals.map((m) => (
                  <div key={m.id} className="text-sm">
                    <p>{m.name}</p>
                    <p className="text-xs text-muted-foreground">
                      P {m.proteinG}g · C {m.carbsG}g · F {m.fatG}g
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
        <Card>
          <CardHeader icon={<Droplet />} title="Preference" />
          <CardContent className="text-sm">{snapshot.profile?.dietaryPreference ?? <span className="text-muted-foreground">No dietary preference recorded</span>}</CardContent>
        </Card>
      </div>
      <div className="mt-4">
        <Roadmap
          items={[
            { label: "Today's meals by slot", done: true },
            { label: "Macro & water totals", done: true },
            { label: "Log meals & water", done: false },
            { label: "Food database", done: false },
            { label: "Meal planner", done: false },
            { label: "Nutrition goals you define", done: false },
            { label: "Grocery list", done: false },
          ]}
        />
      </div>
    </>
  );
}

/* ───────────────────────── Lifestyle ───────────────────────── */

export function LifestylePage() {
  const { snapshot } = useSnapshot();
  const events = [...snapshot.data.lifeEvents].filter((e) => e.date >= snapshot.today).sort((a, b) => a.date.localeCompare(b.date));
  const ICON = { birthday: Gift, anniversary: CalendarHeart, trip: Plane, reminder: CalendarHeart, deadline: CalendarHeart };
  return (
    <>
      <ModuleHeader description="Trips, important dates, reminders and the things you want to experience." />
      <Card>
        <CardHeader icon={<CalendarHeart />} title="Upcoming" description={`${events.length} date${events.length === 1 ? "" : "s"}`} />
        <CardContent>
          {events.length === 0 ? (
            <EmptyState icon={<CalendarHeart />} title="Nothing upcoming" />
          ) : (
            <ul className="divide-y divide-border">
              {events.map((e) => {
                const Icon = ICON[e.kind];
                const d = daysBetween(snapshot.today, e.date);
                return (
                  <li key={e.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <Icon className="size-4 text-muted-foreground" />
                    <span className="flex-1">{e.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatDay(e.date, "EEE d MMM")} · {d === 0 ? "today" : `in ${d}d`}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
      <div className="mt-4">
        <Roadmap
          items={[
            { label: "Important dates (read)", done: true },
            { label: "Dates on dashboard calendar", done: true },
            { label: "Add dates & reminders", done: false },
            { label: "Travel plans & budgets", done: false },
            { label: "Bucket list", done: false },
            { label: "Shopping wishlist", done: false },
            { label: "Experiences journal", done: false },
          ]}
        />
      </div>
    </>
  );
}
