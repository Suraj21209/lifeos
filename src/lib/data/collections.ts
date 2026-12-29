import type {
  BodyMetric,
  Budget,
  CfaTopic,
  FocusSession,
  Goal,
  Habit,
  HabitLog,
  JobApplication,
  LifeEvent,
  Meal,
  Skill,
  StudySession,
  Task,
  Transaction,
  WaterLog,
  Workout,
} from "@/types/domain";

/** Every persisted collection and its record type. Table names in SQL are snake_case of these keys. */
export interface Collections {
  goals: Goal;
  tasks: Task;
  habits: Habit;
  habitLogs: HabitLog;
  focusSessions: FocusSession;
  studySessions: StudySession;
  cfaTopics: CfaTopic;
  transactions: Transaction;
  budgets: Budget;
  workouts: Workout;
  bodyMetrics: BodyMetric;
  meals: Meal;
  waterLogs: WaterLog;
  skills: Skill;
  jobApplications: JobApplication;
  lifeEvents: LifeEvent;
}

export type CollectionName = keyof Collections;

export const COLLECTION_NAMES: CollectionName[] = [
  "goals",
  "tasks",
  "habits",
  "habitLogs",
  "focusSessions",
  "studySessions",
  "cfaTopics",
  "transactions",
  "budgets",
  "workouts",
  "bodyMetrics",
  "meals",
  "waterLogs",
  "skills",
  "jobApplications",
  "lifeEvents",
];

/** What a caller supplies when creating: everything except server-managed fields. */
export type NewRecord<K extends CollectionName> = Omit<Collections[K], "id" | "createdAt" | "updatedAt">;
export type RecordPatch<K extends CollectionName> = Partial<NewRecord<K>>;

export type Dataset = { [K in CollectionName]: Collections[K][] };

export function emptyDataset(): Dataset {
  return Object.fromEntries(COLLECTION_NAMES.map((n) => [n, []])) as unknown as Dataset;
}
