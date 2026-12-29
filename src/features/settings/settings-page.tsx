import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import {
  Database,
  Download,
  FlaskConical,
  Gauge,
  Monitor,
  Moon,
  Palette,
  Plug,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import { PageHeader } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/feedback";
import { toast } from "@/components/ui/toaster";
import { cn } from "@/lib/cn";
import { useAdapter, useProfile, useSaveProfile, useWorkspace } from "@/lib/data/hooks";
import { downloadJson, parseBackup } from "@/lib/data/backup";
import { adapterFor } from "@/lib/data/registry";
import { INTEGRATIONS, type IntegrationState } from "@/lib/integrations";
import { DEFAULT_WEIGHTS, setPrefs, usePrefs, type ScoreWeights, type Theme } from "@/lib/prefs";
import { baseProfile } from "@/lib/profile";
import type { Profile } from "@/types/domain";

/* ───────────── Profile ───────────── */

const optNum = (v: unknown) => (v === "" || v == null || Number.isNaN(Number(v)) ? null : Number(v));
const optStr = (v: unknown) => (v === "" || v == null ? null : String(v));

const profileSchema = z.object({
  displayName: z.string().trim().max(60),
  location: z.string().trim().max(80),
  timezone: z.string().min(1),
  currency: z.string().length(3),
  occupation: z.string().max(80).nullable(),
  employer: z.string().max(80).nullable(),
  education: z.string().max(80).nullable(),
  workStart: z.string().nullable(),
  workEnd: z.string().nullable(),
  wakeTime: z.string().nullable(),
  sleepTime: z.string().nullable(),
  cfaWeeklyHours: z.number().min(0).max(60).nullable(),
  monthlyIncome: z.number().min(0).nullable(),
  monthlySavingsTarget: z.number().min(0).nullable(),
  heightCm: z.number().min(80).max(250).nullable(),
  weightKg: z.number().min(25).max(300).nullable(),
  fitnessLevel: z.enum(["beginner", "intermediate", "advanced"]).nullable(),
  dietaryPreference: z.string().max(120).nullable(),
  careerTargets: z.string().max(200),
  skills: z.string().max(600),
});
type ProfileValues = z.infer<typeof profileSchema>;

function ProfileSection({ profile }: { profile: Profile }) {
  const save = useSaveProfile();
  const ws = useWorkspace();
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty, isSubmitting },
    reset,
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: toValues(profile),
  });
  useEffect(() => reset(toValues(profile)), [profile, reset]);

  const onSubmit = async (v: ProfileValues) => {
    const { workStart, workEnd, careerTargets, skills, ...rest } = v;
    await save.mutateAsync({
      ...profile,
      ...rest,
      workHours: workStart && workEnd ? { start: workStart, end: workEnd, days: profile.workHours?.days ?? [1, 2, 3, 4, 5] } : null,
      careerTargets: careerTargets.split(",").map((s) => s.trim()).filter(Boolean),
      skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
    });
    toast({ title: "Profile saved" });
  };

  const unknown = <span className="text-subtle-foreground">Unknown until you add it</span>;

  return (
    <Card id="profile">
      <CardHeader icon={<UserRound />} title="Profile" description={ws === "demo" ? "Demo workspace profile with sample schedule values" : "Everything here is editable. Blank means unknown."} />
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Name" htmlFor="p-name">
              <Input id="p-name" {...register("displayName")} />
            </Field>
            <Field label="Location" htmlFor="p-loc">
              <Input id="p-loc" {...register("location")} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Timezone" htmlFor="p-tz">
                <Input id="p-tz" {...register("timezone")} />
              </Field>
              <Field label="Currency" htmlFor="p-cur" error={errors.currency?.message}>
                <Input id="p-cur" maxLength={3} {...register("currency")} />
              </Field>
            </div>
            <Field label="Role" htmlFor="p-role">
              <Input id="p-role" {...register("occupation", { setValueAs: optStr })} />
            </Field>
            <Field label="Employer" htmlFor="p-emp">
              <Input id="p-emp" {...register("employer", { setValueAs: optStr })} />
            </Field>
            <Field label="Education" htmlFor="p-edu">
              <Input id="p-edu" {...register("education", { setValueAs: optStr })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Work starts" htmlFor="p-ws">
                <Input id="p-ws" type="time" {...register("workStart", { setValueAs: optStr })} />
              </Field>
              <Field label="Work ends" htmlFor="p-we">
                <Input id="p-we" type="time" {...register("workEnd", { setValueAs: optStr })} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Wake" htmlFor="p-wake">
                <Input id="p-wake" type="time" {...register("wakeTime", { setValueAs: optStr })} />
              </Field>
              <Field label="Bedtime" htmlFor="p-bed">
                <Input id="p-bed" type="time" {...register("sleepTime", { setValueAs: optStr })} />
              </Field>
            </div>
            <Field label="CFA hours / week" htmlFor="p-cfa" error={errors.cfaWeeklyHours?.message} hint={profile.cfaWeeklyHours == null ? unknown : undefined}>
              <Input id="p-cfa" type="number" step={0.5} {...register("cfaWeeklyHours", { setValueAs: optNum })} />
            </Field>
            <Field label="Monthly take-home (INR)" htmlFor="p-inc" hint={profile.monthlyIncome == null ? unknown : undefined}>
              <Input id="p-inc" type="number" {...register("monthlyIncome", { setValueAs: optNum })} />
            </Field>
            <Field label="Savings target / month (INR)" htmlFor="p-sav">
              <Input id="p-sav" type="number" {...register("monthlySavingsTarget", { setValueAs: optNum })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Height (cm)" htmlFor="p-h" error={errors.heightCm?.message}>
                <Input id="p-h" type="number" {...register("heightCm", { setValueAs: optNum })} />
              </Field>
              <Field label="Weight (kg)" htmlFor="p-w" error={errors.weightKg?.message}>
                <Input id="p-w" type="number" step={0.1} {...register("weightKg", { setValueAs: optNum })} />
              </Field>
            </div>
            <Field label="Fitness level" htmlFor="p-fit">
              <Select id="p-fit" {...register("fitnessLevel", { setValueAs: optStr })}>
                <option value="">Unknown</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </Select>
            </Field>
            <Field label="Dietary preference" htmlFor="p-diet">
              <Input id="p-diet" {...register("dietaryPreference", { setValueAs: optStr })} />
            </Field>
            <Field label="Target countries" htmlFor="p-ct" hint="Comma separated">
              <Input id="p-ct" {...register("careerTargets")} />
            </Field>
            <Field label="Skills" htmlFor="p-sk" hint="Comma separated" className="sm:col-span-2">
              <Input id="p-sk" {...register("skills")} />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={!isDirty} onClick={() => reset(toValues(profile))}>
              Discard
            </Button>
            <Button type="submit" disabled={!isDirty || isSubmitting}>
              Save profile
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function toValues(p: Profile): ProfileValues {
  return {
    displayName: p.displayName,
    location: p.location,
    timezone: p.timezone,
    currency: p.currency,
    occupation: p.occupation,
    employer: p.employer,
    education: p.education,
    workStart: p.workHours?.start ?? null,
    workEnd: p.workHours?.end ?? null,
    wakeTime: p.wakeTime,
    sleepTime: p.sleepTime,
    cfaWeeklyHours: p.cfaWeeklyHours,
    monthlyIncome: p.monthlyIncome,
    monthlySavingsTarget: p.monthlySavingsTarget,
    heightCm: p.heightCm,
    weightKg: p.weightKg,
    fitnessLevel: p.fitnessLevel,
    dietaryPreference: p.dietaryPreference,
    careerTargets: p.careerTargets.join(", "),
    skills: p.skills.join(", "),
  };
}

/* ───────────── Score weights ───────────── */

function ScoreSection() {
  const { scoreWeights, focusTargetMin } = usePrefs();
  const keys = Object.keys(DEFAULT_WEIGHTS) as (keyof ScoreWeights)[];
  const total = keys.reduce((a, k) => a + scoreWeights[k], 0);
  const label: Record<keyof ScoreWeights, string> = { tasks: "Tasks completed", habits: "Habit check-ins", focus: "Focus minutes", learning: "Study vs weekly target", fitness: "Workout or steps" };
  return (
    <Card id="score">
      <CardHeader icon={<Gauge />} title="Productivity score" description="Choose what counts toward your daily score. Signals with nothing to measure are left out, not scored as zero." />
      <CardContent className="space-y-4">
        {keys.map((k) => (
          <div key={k} className="grid grid-cols-[150px_1fr_56px] items-center gap-3">
            <label htmlFor={`w-${k}`} className="text-sm">
              {label[k]}
            </label>
            <input
              id={`w-${k}`}
              type="range"
              min={0}
              max={50}
              step={5}
              value={scoreWeights[k]}
              onChange={(e) => setPrefs((p) => ({ scoreWeights: { ...p.scoreWeights, [k]: Number(e.target.value) } }))}
              className="accent-[var(--primary)]"
            />
            <span className="text-right text-xs text-muted-foreground tabular">{total ? Math.round((scoreWeights[k] / total) * 100) : 0}%</span>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
          <label htmlFor="focus-target" className="text-sm">
            Daily focus target
          </label>
          <Select id="focus-target" className="w-32" value={focusTargetMin} onChange={(e) => setPrefs({ focusTargetMin: Number(e.target.value) })}>
            {[60, 90, 120, 180, 240, 300].map((m) => (
              <option key={m} value={m}>
                {m / 60}h
              </option>
            ))}
          </Select>
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setPrefs({ scoreWeights: DEFAULT_WEIGHTS, focusTargetMin: 180 })}>
            <RotateCcw /> Reset defaults
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/* ───────────── Workspace & data ───────────── */

function DataSection() {
  const ws = useWorkspace();
  const adapter = useAdapter();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const exportBackup = async () => {
    const backup = await adapter.exportAll();
    downloadJson(`lifeos-${ws}-backup-${new Date().toISOString().slice(0, 10)}.json`, backup);
    toast({ title: "Backup downloaded", body: "Keep it somewhere safe. It contains everything in this workspace." });
  };

  const importBackup = async (file: File) => {
    setBusy(true);
    try {
      const backup = parseBackup(await file.text());
      if (!confirm(`Replace everything in the ${ws} workspace with this backup from ${backup.exportedAt.slice(0, 10)}?`)) return;
      await adapter.importAll(backup);
      await qc.invalidateQueries();
      toast({ title: "Backup restored" });
    } catch (err) {
      toast({ title: "Import failed", body: err instanceof Error ? err.message : String(err), tone: "critical" });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const resetDemo = async () => {
    await adapterFor("demo").clear();
    await qc.invalidateQueries();
    toast({ title: "Demo data regenerated" });
  };

  const deletePersonal = async () => {
    if (!confirm("Permanently delete your personal workspace from this browser? Export a backup first if you want to keep it.")) return;
    await adapterFor("personal").clear();
    setPrefs({ workspace: null });
    qc.clear();
    navigate("/welcome");
  };

  return (
    <Card id="data">
      <CardHeader icon={<Database />} title="Workspace & data" description="Demo and personal data are stored separately and never mix." />
      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/30 p-3">
          {ws === "demo" ? <FlaskConical className="size-4 text-warning" /> : <UserRound className="size-4 text-primary" />}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{ws === "demo" ? "Demo workspace" : "Personal workspace"}</p>
            <p className="text-xs text-muted-foreground">{ws === "demo" ? "Sample data for exploring" : "Stored in this browser's local storage"}</p>
          </div>
          <Button variant="secondary" size="sm" asChild>
            <Link to="/welcome">Switch workspace</Link>
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void exportBackup()}>
            <Download /> Export backup (JSON)
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => fileRef.current?.click()}>
            <Upload /> Import backup
          </Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && void importBackup(e.target.files[0])} />
        </div>
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          {ws === "demo" ? (
            <Button variant="outline" onClick={() => void resetDemo()}>
              <RotateCcw /> Regenerate demo data
            </Button>
          ) : (
            <Button variant="danger" onClick={() => void deletePersonal()}>
              <Trash2 /> Delete personal workspace
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/* ───────────── Appearance ───────────── */

function AppearanceSection() {
  const { theme } = usePrefs();
  const opts: { v: Theme; label: string; icon: typeof Sun }[] = [
    { v: "dark", label: "Dark", icon: Moon },
    { v: "light", label: "Light", icon: Sun },
    { v: "system", label: "System", icon: Monitor },
  ];
  return (
    <Card>
      <CardHeader icon={<Palette />} title="Appearance" />
      <CardContent>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Theme">
          {opts.map((o) => (
            <button
              key={o.v}
              role="radio"
              aria-checked={theme === o.v}
              onClick={() => setPrefs({ theme: o.v })}
              className={cn(
                "flex flex-col items-center gap-2 rounded-lg border p-3 text-xs font-medium transition-colors",
                theme === o.v ? "border-primary bg-primary/10" : "border-border hover:bg-muted",
              )}
            >
              <o.icon className="size-4" /> {o.label}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

/* ───────────── Integrations ───────────── */

const STATE_BADGE: Record<IntegrationState, { label: string; variant: "good" | "accent" | "warning" | "default" }> = {
  connected: { label: "Connected", variant: "good" },
  available: { label: "Ready to enable", variant: "accent" },
  "needs-setup": { label: "Needs setup", variant: "warning" },
  planned: { label: "Not connected", variant: "default" },
};

function IntegrationsSection() {
  const [, force] = useState(0);
  return (
    <Card id="integrations">
      <CardHeader icon={<Plug />} title="Integrations" description="Real connection status. Nothing is marked connected unless it is." />
      <CardContent>
        <ul className="divide-y divide-border">
          {INTEGRATIONS.map((i) => {
            const st = i.state();
            return (
              <li key={i.id} className="flex flex-wrap items-start gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">{i.name}</p>
                    <Badge variant={STATE_BADGE[st].variant}>{STATE_BADGE[st].label}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{i.purpose}</p>
                  <p className="mt-1 text-xs text-subtle-foreground">{i.detail()}</p>
                </div>
                {i.id === "notifications" && st === "available" && typeof Notification !== "undefined" && Notification.permission === "default" && (
                  <Button size="sm" variant="secondary" onClick={() => void Notification.requestPermission().then(() => force((x) => x + 1))}>
                    Allow
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-[11px] text-subtle-foreground">Setup guides for each integration are in docs/INTEGRATIONS.md in the repository.</p>
      </CardContent>
    </Card>
  );
}

export default function SettingsPage() {
  const { data: profile, isLoading } = useProfile();
  const ws = useWorkspace();
  const save = useSaveProfile();
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash, isLoading]);

  return (
    <>
      <PageHeader title="Settings" description="Profile, scoring, appearance, data and integrations." />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {isLoading ? (
            <Skeleton className="h-96" />
          ) : profile ? (
            <ProfileSection profile={profile} />
          ) : (
            <Card className="p-6">
              <p className="text-sm text-muted-foreground">No profile in this {ws} workspace yet.</p>
              <div className="mt-3 flex gap-2">
                <Button asChild>
                  <Link to="/onboarding">Run onboarding</Link>
                </Button>
                <Button variant="secondary" onClick={() => void save.mutateAsync(baseProfile())}>
                  Start with a blank profile
                </Button>
              </div>
            </Card>
          )}
          <ScoreSection />
          <IntegrationsSection />
        </div>
        <div className="space-y-4">
          <AppearanceSection />
          <DataSection />
        </div>
      </div>
    </>
  );
}
