import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, FlaskConical, Lock, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/controls";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toaster";
import { cn } from "@/lib/cn";
import { adapterFor } from "@/lib/data/registry";
import { CFA_L1_TOPICS } from "@/lib/data/demo-seed";
import { shiftDay, todayKey } from "@/lib/dates";
import { AREA_META } from "@/lib/insights/areas";
import { getPrefs, setPrefs } from "@/lib/prefs";
import { baseProfile, PROFILE_DEFAULTS } from "@/lib/profile";
import { LIFE_AREAS, type LifeArea, type Profile } from "@/types/domain";

/* ───────────── Welcome ───────────── */

export function WelcomePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { workspace } = getPrefs();
  const [hasPersonal] = useState(() => localStorage.getItem("lifeos:data:personal:v1") !== null);

  const enterDemo = () => {
    setPrefs({ workspace: "demo" });
    qc.clear();
    navigate("/");
  };
  const enterPersonal = () => {
    setPrefs({ workspace: "personal" });
    qc.clear();
    navigate("/");
  };

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-12">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-0 h-[480px] w-[880px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
      </div>
      <div className="relative w-full max-w-3xl animate-slide-up">
        <div className="mb-10 text-center">
          <div className="mx-auto mb-6 grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-[#9b8cff] to-[#5b3fd9] shadow-[0_0_40px_-6px_rgba(139,124,246,0.8)]">
            <div className="size-4 rounded-full border-[2.5px] border-white/90" />
          </div>
          <h1 className="text-4xl font-semibold tracking-[-0.035em]">Your life, as one system.</h1>
          <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
            Career, learning, money, health, habits and goals, connected so that today's tasks add up to the person you want to become.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card className="flex flex-col p-6">
            <div className="mb-4 grid size-9 place-items-center rounded-lg bg-primary/15 text-primary">
              <Rocket className="size-4" />
            </div>
            <h2 className="font-semibold">{hasPersonal ? "Continue my LIFEOS" : "Set up my LIFEOS"}</h2>
            <p className="mt-1.5 flex-1 text-sm text-muted-foreground">
              {hasPersonal
                ? "Pick up where you left off in your personal workspace."
                : "A short onboarding (about 3 minutes). Anything you skip stays blank. LIFEOS never guesses your numbers."}
            </p>
            <div className="mt-5 flex gap-2">
              {hasPersonal ? (
                <>
                  <Button onClick={enterPersonal}>
                    Open workspace <ArrowRight />
                  </Button>
                  <Button variant="ghost" asChild>
                    <Link to="/onboarding">Re-run onboarding</Link>
                  </Button>
                </>
              ) : (
                <Button asChild>
                  <Link to="/onboarding">
                    Start onboarding <ArrowRight />
                  </Link>
                </Button>
              )}
            </div>
          </Card>
          <Card className="flex flex-col p-6">
            <div className="mb-4 grid size-9 place-items-center rounded-lg bg-status-warning/15 text-warning">
              <FlaskConical className="size-4" />
            </div>
            <h2 className="font-semibold">Explore the demo</h2>
            <p className="mt-1.5 flex-1 text-sm text-muted-foreground">
              A fully populated sample workspace. Every number in it is illustrative, and it's stored separately from your real data.
            </p>
            <div className="mt-5">
              <Button variant="secondary" onClick={enterDemo}>
                {workspace === "demo" ? "Back to demo" : "Open demo"}
              </Button>
            </div>
          </Card>
        </div>
        <p className="mt-8 flex items-center justify-center gap-1.5 text-xs text-subtle-foreground">
          <Lock className="size-3" /> Data stays in this browser until you connect a backend. Export a backup any time from Settings.
        </p>
      </div>
    </div>
  );
}

/* ───────────── Onboarding ───────────── */

const optNum = (v: unknown) => (v === "" || v == null || Number.isNaN(Number(v)) ? null : Number(v));
const optStr = (v: unknown) => (v === "" || v == null ? null : String(v));

const schema = z.object({
  displayName: z.string().trim().min(1, "What should LIFEOS call you?").max(60),
  location: z.string().trim().max(80),
  timezone: z.string().trim().min(1),
  currency: z.string().length(3),
  occupation: z.string().trim().max(80),
  employer: z.string().trim().max(80),
  workStart: z.string().nullable(),
  workEnd: z.string().nullable(),
  workDays: z.array(z.number()),
  wakeTime: z.string().nullable(),
  sleepTime: z.string().nullable(),
  cfaWeeklyHours: z.number().min(0, "Can't be negative").max(60, "That's more than a full-time job").nullable(),
  interests: z.string().max(600),
  monthlyIncome: z.number().min(0).max(1e9).nullable(),
  monthlySavingsTarget: z.number().min(0).max(1e9).nullable(),
  heightCm: z.number().min(80, "Check the height").max(250, "Check the height").nullable(),
  weightKg: z.number().min(25, "Check the weight").max(300, "Check the weight").nullable(),
  fitnessLevel: z.enum(["beginner", "intermediate", "advanced"]).nullable(),
  dietaryPreference: z.string().max(120).nullable(),
  focusAreas: z.array(z.enum(LIFE_AREAS)).min(1, "Pick at least one"),
  starterCfa: z.boolean(),
  starterCareer: z.boolean(),
});
type Values = z.infer<typeof schema>;

const STEPS: { title: string; subtitle: string; fields: (keyof Values)[] }[] = [
  { title: "About you", subtitle: "The basics. Timezone and currency default to India; change anything that doesn't fit.", fields: ["displayName", "location", "timezone", "currency"] },
  { title: "Work & rhythm", subtitle: "Used by the daily planner so it never schedules over work or sleep.", fields: ["occupation", "employer", "workStart", "workEnd", "workDays", "wakeTime", "sleepTime"] },
  { title: "Learning", subtitle: "How much study time you can really commit each week, and what you're interested in.", fields: ["cfaWeeklyHours", "interests"] },
  { title: "Money & health", subtitle: "All optional. Leave blank and LIFEOS will say 'unknown' instead of guessing.", fields: ["monthlyIncome", "monthlySavingsTarget", "heightCm", "weightKg", "fitnessLevel", "dietaryPreference"] },
  { title: "Focus", subtitle: "What matters most right now, and optional starting points.", fields: ["focusAreas", "starterCfa", "starterCareer"] },
];

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function OnboardingPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    trigger,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      displayName: "",
      location: "",
      timezone: PROFILE_DEFAULTS.timezone,
      currency: PROFILE_DEFAULTS.currency,
      occupation: "",
      employer: "",
      workStart: null,
      workEnd: null,
      workDays: [1, 2, 3, 4, 5],
      wakeTime: null,
      sleepTime: null,
      cfaWeeklyHours: null,
      interests: "",
      monthlyIncome: null,
      monthlySavingsTarget: null,
      heightCm: null,
      weightKg: null,
      fitnessLevel: null,
      dietaryPreference: null,
      focusAreas: ["career", "learning", "finance", "fitness"],
      starterCfa: true,
      starterCareer: true,
    },
  });

  const next = async () => {
    if (await trigger(STEPS[step]!.fields)) setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const finish = async (v: Values) => {
    setSaving(true);
    try {
      const adapter = adapterFor("personal");
      const existing = await adapter.getProfile();
      const profile: Profile = baseProfile({
        ...existing,
        displayName: v.displayName,
        location: v.location,
        timezone: v.timezone,
        currency: v.currency,
        occupation: v.occupation || null,
        employer: v.employer || null,
        workHours: v.workStart && v.workEnd ? { start: v.workStart, end: v.workEnd, days: v.workDays } : null,
        wakeTime: v.wakeTime,
        sleepTime: v.sleepTime,
        cfaWeeklyHours: v.cfaWeeklyHours,
        interests: v.interests.split(",").map((s) => s.trim()).filter(Boolean),
        monthlyIncome: v.monthlyIncome,
        monthlySavingsTarget: v.monthlySavingsTarget,
        heightCm: v.heightCm,
        weightKg: v.weightKg,
        fitnessLevel: v.fitnessLevel,
        dietaryPreference: v.dietaryPreference,
        focusAreas: v.focusAreas,
        onboardedAt: new Date().toISOString(),
      });
      await adapter.saveProfile(profile);

      const goals = await adapter.list("goals");
      const today = todayKey();
      if (v.starterCfa && !goals.some((g) => g.title === "Pass CFA Level 1")) {
        await adapter.create("goals", {
          title: "Pass CFA Level 1",
          description: "Set your exam window and work through all ten topics.",
          horizon: "annual",
          area: "learning",
          priority: "high",
          status: "active",
          deadline: null,
          progress: 0,
          milestones: [
            { id: crypto.randomUUID(), title: "Choose and register for an exam window", done: false, dueDate: shiftDay(today, 14) },
            { id: crypto.randomUUID(), title: "Finish Ethics + Quantitative Methods", done: false, dueDate: null },
            { id: crypto.randomUUID(), title: "Complete first full mock exam", done: false, dueDate: null },
          ],
          parentId: null,
        });
        if ((await adapter.list("cfaTopics")).length === 0)
          for (const t of CFA_L1_TOPICS) await adapter.create("cfaTopics", { ...t, progress: 0, lastReviewed: null, confidence: null });
      }
      if (v.starterCareer && !goals.some((g) => g.title.startsWith("Explore international"))) {
        await adapter.create("goals", {
          title: "Explore international career opportunities",
          description: "Understand the market, the skills gap and the companies worth targeting.",
          horizon: "annual",
          area: "career",
          priority: "medium",
          status: "active",
          deadline: null,
          progress: 0,
          milestones: [
            { id: crypto.randomUUID(), title: "List 10 target companies", done: false, dueDate: null },
            { id: crypto.randomUUID(), title: "Skills gap analysis against 5 job descriptions", done: false, dueDate: null },
          ],
          parentId: null,
        });
      }
      setPrefs({ workspace: "personal" });
      qc.clear();
      toast({ title: `Welcome, ${v.displayName}`, body: "Your workspace is ready." });
      navigate("/");
    } catch (err) {
      toast({ title: "Couldn't finish setup", body: err instanceof Error ? err.message : String(err), tone: "critical" });
    } finally {
      setSaving(false);
    }
  };

  const s = STEPS[step]!;
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-xl animate-slide-up">
        <div className="mb-6 flex items-center gap-2">
          {STEPS.map((x, i) => (
            <div key={x.title} className={cn("h-1 flex-1 rounded-full transition-colors", i <= step ? "bg-primary" : "bg-muted")} />
          ))}
        </div>
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
          Step {step + 1} of {STEPS.length}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{s.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{s.subtitle}</p>

        <Card className="mt-6 p-6">
          <form
            onSubmit={handleSubmit(finish)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && step < STEPS.length - 1 && (e.target as HTMLElement).tagName !== "TEXTAREA") {
                e.preventDefault();
                void next();
              }
            }}
            noValidate
            className="grid gap-4"
          >
            {step === 0 && (
              <>
                <Field label="Your name" htmlFor="o-name" error={errors.displayName?.message}>
                  <Input id="o-name" autoFocus placeholder="First name is fine" aria-invalid={!!errors.displayName} {...register("displayName")} />
                </Field>
                <Field label="Location" htmlFor="o-loc">
                  <Input id="o-loc" placeholder="City, country" {...register("location")} />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Timezone" htmlFor="o-tz">
                    <Select id="o-tz" {...register("timezone")}>
                      {["Asia/Kolkata", "Asia/Singapore", "Asia/Dubai", "Europe/London", "America/New_York", "UTC"].map((z) => (
                        <option key={z}>{z}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Currency" htmlFor="o-cur">
                    <Select id="o-cur" {...register("currency")}>
                      {["INR", "SGD", "USD", "GBP", "EUR", "AED"].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </Select>
                  </Field>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Role" htmlFor="o-role">
                    <Input id="o-role" {...register("occupation")} />
                  </Field>
                  <Field label="Employer" htmlFor="o-emp">
                    <Input id="o-emp" {...register("employer")} />
                  </Field>
                  <Field label="Work starts" htmlFor="o-ws" hint="Leave blank if it varies">
                    <Input id="o-ws" type="time" {...register("workStart", { setValueAs: optStr })} />
                  </Field>
                  <Field label="Work ends" htmlFor="o-we">
                    <Input id="o-we" type="time" {...register("workEnd", { setValueAs: optStr })} />
                  </Field>
                </div>
                <Controller
                  control={control}
                  name="workDays"
                  render={({ field }) => (
                    <Field label="Work days">
                      <div className="flex flex-wrap gap-1.5">
                        {DAYS.map((d, i) => {
                          const on = field.value.includes(i);
                          return (
                            <button
                              type="button"
                              key={d}
                              aria-pressed={on}
                              onClick={() => field.onChange(on ? field.value.filter((x) => x !== i) : [...field.value, i].sort())}
                              className={cn(
                                "h-8 rounded-md border px-2.5 text-xs font-medium transition-colors",
                                on ? "border-primary bg-primary/15" : "border-border text-muted-foreground hover:bg-muted",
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
                  <Field label="Usual wake time" htmlFor="o-wake">
                    <Input id="o-wake" type="time" {...register("wakeTime", { setValueAs: optStr })} />
                  </Field>
                  <Field label="Usual bedtime" htmlFor="o-sleep">
                    <Input id="o-sleep" type="time" {...register("sleepTime", { setValueAs: optStr })} />
                  </Field>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <Field label="CFA study hours per week" htmlFor="o-cfa" error={errors.cfaWeeklyHours?.message} hint="Leave blank if you're not studying for CFA. Starting at the low end of what you can manage is more sustainable.">
                  <Input id="o-cfa" type="number" min={0} max={60} step={0.5} placeholder="e.g. 8" {...register("cfaWeeklyHours", { setValueAs: optNum })} />
                </Field>
                <Field label="Interests (comma separated)" htmlFor="o-int">
                  <Textarea id="o-int" rows={3} placeholder="e.g. data engineering, AI, personal finance" {...register("interests")} />
                </Field>
              </>
            )}

            {step === 3 && (
              <>
                <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                  <Lock className="mt-0.5 size-3.5 shrink-0" />
                  Stored only in this browser. LIFEOS never asks for bank logins, card numbers or passwords.
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Monthly take-home (INR)" htmlFor="o-inc" error={errors.monthlyIncome?.message}>
                    <Input id="o-inc" type="number" min={0} placeholder="Optional" {...register("monthlyIncome", { setValueAs: optNum })} />
                  </Field>
                  <Field label="Monthly savings target (INR)" htmlFor="o-sav" error={errors.monthlySavingsTarget?.message}>
                    <Input id="o-sav" type="number" min={0} placeholder="Optional" {...register("monthlySavingsTarget", { setValueAs: optNum })} />
                  </Field>
                  <Field label="Height (cm)" htmlFor="o-h" error={errors.heightCm?.message}>
                    <Input id="o-h" type="number" placeholder="Optional" {...register("heightCm", { setValueAs: optNum })} />
                  </Field>
                  <Field label="Weight (kg)" htmlFor="o-w" error={errors.weightKg?.message}>
                    <Input id="o-w" type="number" step={0.1} placeholder="Optional" {...register("weightKg", { setValueAs: optNum })} />
                  </Field>
                  <Field label="Fitness level" htmlFor="o-fit">
                    <Select id="o-fit" {...register("fitnessLevel", { setValueAs: optStr })}>
                      <option value="">Prefer not to say</option>
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </Select>
                  </Field>
                  <Field label="Dietary preference" htmlFor="o-diet">
                    <Input id="o-diet" placeholder="e.g. vegetarian" {...register("dietaryPreference", { setValueAs: optStr })} />
                  </Field>
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <Controller
                  control={control}
                  name="focusAreas"
                  render={({ field }) => (
                    <Field label="Focus areas right now" error={errors.focusAreas?.message}>
                      <div className="flex flex-wrap gap-1.5">
                        {LIFE_AREAS.map((a: LifeArea) => {
                          const on = field.value.includes(a);
                          return (
                            <button
                              type="button"
                              key={a}
                              aria-pressed={on}
                              onClick={() => field.onChange(on ? field.value.filter((x) => x !== a) : [...field.value, a])}
                              className={cn(
                                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
                                on ? "border-primary bg-primary/15" : "border-border text-muted-foreground hover:bg-muted",
                              )}
                            >
                              {on && <Check className="size-3" />}
                              {AREA_META[a].label}
                            </button>
                          );
                        })}
                      </div>
                    </Field>
                  )}
                />
                <div className="space-y-2.5 rounded-lg border border-border p-3">
                  <p className="text-xs font-medium text-muted-foreground">Starting points from your stated interests (optional)</p>
                  <Controller
                    control={control}
                    name="starterCfa"
                    render={({ field }) => (
                      <label className="flex items-start gap-2.5 text-sm">
                        <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} className="mt-0.5" />
                        <span>
                          “Pass CFA Level 1” goal + the ten official topics to track
                          <span className="block text-xs text-muted-foreground">No exam date is assumed. You set it.</span>
                        </span>
                      </label>
                    )}
                  />
                  <Controller
                    control={control}
                    name="starterCareer"
                    render={({ field }) => (
                      <label className="flex items-start gap-2.5 text-sm">
                        <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} className="mt-0.5" />
                        <span>“Explore international career opportunities” goal</span>
                      </label>
                    )}
                  />
                </div>
              </>
            )}

            <div className="mt-2 flex items-center justify-between border-t border-border pt-4">
              {step === 0 ? (
                <Button variant="ghost" asChild>
                  <Link to="/welcome">
                    <ArrowLeft /> Back
                  </Link>
                </Button>
              ) : (
                <Button variant="ghost" onClick={() => setStep((x) => x - 1)}>
                  <ArrowLeft /> Back
                </Button>
              )}
              {step < STEPS.length - 1 ? (
                <Button onClick={() => void next()}>
                  Continue <ArrowRight />
                </Button>
              ) : (
                <Button type="submit" disabled={saving}>
                  {saving ? "Setting up…" : "Finish setup"} <Check />
                </Button>
              )}
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
