/**
 * LIFEOS domain model.
 *
 * Dates are ISO strings. "Day keys" are local calendar dates in yyyy-MM-dd.
 * Money is stored as integer paise-free rupees (number, INR by default).
 * Every record has id/createdAt/updatedAt so it can sync to Postgres unchanged
 * (camelCase here ↔ snake_case in SQL; see src/lib/data/case.ts).
 */

export type ID = string;
export type DayKey = string; // yyyy-MM-dd
export type ISODateTime = string;

export interface BaseRecord {
  id: ID;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

/* ───────────── Profile ───────────── */

export interface Profile {
  displayName: string;
  location: string;
  timezone: string;
  currency: string;
  occupation: string | null;
  employer: string | null;
  education: string | null;
  interests: string[];
  careerTargets: string[]; // target countries
  skills: string[];
  // Collected during onboarding — never invented.
  workHours: { start: string; end: string; days: number[] } | null; // days: 0=Sun
  wakeTime: string | null;
  sleepTime: string | null;
  cfaWeeklyHours: number | null;
  monthlyIncome: number | null;
  monthlySavingsTarget: number | null;
  heightCm: number | null;
  weightKg: number | null;
  fitnessLevel: "beginner" | "intermediate" | "advanced" | null;
  dietaryPreference: string | null;
  focusAreas: LifeArea[];
  onboardedAt: ISODateTime | null;
}

/* ───────────── Areas ───────────── */

export const LIFE_AREAS = [
  "career",
  "learning",
  "finance",
  "fitness",
  "nutrition",
  "habits",
  "lifestyle",
  "personal",
] as const;
export type LifeArea = (typeof LIFE_AREAS)[number];

export type Priority = "low" | "medium" | "high" | "urgent";

/* ───────────── Goals ───────────── */

export const GOAL_HORIZONS = [
  "lifetime",
  "five-year",
  "annual",
  "quarterly",
  "monthly",
  "weekly",
  "daily",
] as const;
export type GoalHorizon = (typeof GOAL_HORIZONS)[number];

export type GoalStatus = "active" | "completed" | "paused" | "abandoned";

export interface Milestone {
  id: ID;
  title: string;
  done: boolean;
  dueDate: DayKey | null;
}

export interface Goal extends BaseRecord {
  title: string;
  description: string;
  horizon: GoalHorizon;
  area: LifeArea;
  priority: Priority;
  status: GoalStatus;
  deadline: DayKey | null;
  /** Manual progress. When milestones exist, progress is derived from them instead. */
  progress: number;
  milestones: Milestone[];
  parentId: ID | null;
}

/* ───────────── Tasks ───────────── */

export type TaskStatus = "todo" | "in-progress" | "done";
export type Recurrence = "none" | "daily" | "weekdays" | "weekly" | "monthly";

export interface Task extends BaseRecord {
  title: string;
  notes: string;
  status: TaskStatus;
  priority: Priority;
  area: LifeArea;
  dueDate: DayKey | null;
  estimateMin: number | null;
  goalId: ID | null;
  dependsOn: ID[];
  recurrence: Recurrence;
  completedAt: ISODateTime | null;
  /** Optional time block on the due date, HH:mm. */
  scheduledStart: string | null;
}

/* ───────────── Habits ───────────── */

export type HabitRoutine = "morning" | "evening" | "anytime";

export interface Habit extends BaseRecord {
  name: string;
  area: LifeArea;
  routine: HabitRoutine;
  /** Days of week the habit is expected, 0=Sun … 6=Sat. */
  schedule: number[];
  targetPerDay: number;
  archived: boolean;
  goalId: ID | null;
}

export interface HabitLog extends BaseRecord {
  habitId: ID;
  date: DayKey;
  count: number;
}

/* ───────────── Focus ───────────── */

export interface FocusSession extends BaseRecord {
  taskId: ID | null;
  area: LifeArea;
  startedAt: ISODateTime;
  minutes: number;
  label: string;
}

/* ───────────── Learning ───────────── */

export interface StudySession extends BaseRecord {
  subject: string; // e.g. "CFA L1 · Ethics"
  track: "cfa" | "technical" | "other";
  date: DayKey;
  minutes: number;
  notes: string;
}

export interface CfaTopic extends BaseRecord {
  name: string;
  weightPct: string; // official weight range, e.g. "15-20%"
  progress: number; // 0-100
  lastReviewed: DayKey | null;
  confidence: 1 | 2 | 3 | 4 | 5 | null;
}

/* ───────────── Finance ───────────── */

export type TransactionKind = "income" | "expense";

export interface Transaction extends BaseRecord {
  kind: TransactionKind;
  amount: number;
  category: string;
  date: DayKey;
  note: string;
  recurring: boolean;
}

export interface Budget extends BaseRecord {
  category: string;
  monthlyLimit: number;
}

/* ───────────── Fitness & health ───────────── */

export interface Workout extends BaseRecord {
  date: DayKey;
  type: "strength" | "cardio" | "mobility" | "sport" | "walk";
  title: string;
  minutes: number;
  intensity: 1 | 2 | 3 | 4 | 5;
}

export interface BodyMetric extends BaseRecord {
  date: DayKey;
  weightKg: number | null;
  sleepHours: number | null;
  restingHr: number | null;
  steps: number | null;
}

/* ───────────── Nutrition ───────────── */

export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";

export interface Meal extends BaseRecord {
  date: DayKey;
  slot: MealSlot;
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface WaterLog extends BaseRecord {
  date: DayKey;
  ml: number;
}

/* ───────────── Career ───────────── */

export interface Skill extends BaseRecord {
  name: string;
  category: "data" | "ai" | "cloud" | "software" | "finance" | "soft";
  level: 1 | 2 | 3 | 4 | 5;
  target: 1 | 2 | 3 | 4 | 5;
}

export interface JobApplication extends BaseRecord {
  company: string;
  role: string;
  country: string;
  stage: "researching" | "applied" | "interviewing" | "offer" | "rejected" | "withdrawn";
  appliedOn: DayKey | null;
  link: string;
}

/* ───────────── Lifestyle ───────────── */

export interface LifeEvent extends BaseRecord {
  title: string;
  date: DayKey;
  kind: "birthday" | "anniversary" | "trip" | "reminder" | "deadline";
}

/* ───────────── Notifications ───────────── */

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  tone: "info" | "warning" | "critical" | "good";
  href: string;
}
