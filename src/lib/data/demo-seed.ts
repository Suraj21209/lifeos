/**
 * DEMO DATA — sample records so LIFEOS can be explored before real use.
 * Nothing here describes the actual user. It lives in its own storage
 * namespace ("demo") and the UI shows a persistent "Demo data" banner.
 * Dates are generated relative to today so the demo always looks current.
 */
import { newId } from "@/lib/id";
import { lastNDays, shiftDay, todayKey, weekdayOf } from "@/lib/dates";
import { baseProfile } from "@/lib/profile";
import type {
  BaseRecord,
  CfaTopic,
  Goal,
  Habit,
  HabitLog,
  Milestone,
  Profile,
  Task,
} from "@/types/domain";
import { emptyDataset, type Dataset } from "./collections";

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const CFA_L1_TOPICS: { name: string; weightPct: string }[] = [
  { name: "Ethical & Professional Standards", weightPct: "15–20%" },
  { name: "Quantitative Methods", weightPct: "6–9%" },
  { name: "Economics", weightPct: "6–9%" },
  { name: "Financial Statement Analysis", weightPct: "11–14%" },
  { name: "Corporate Issuers", weightPct: "6–9%" },
  { name: "Equity Investments", weightPct: "11–14%" },
  { name: "Fixed Income", weightPct: "11–14%" },
  { name: "Derivatives", weightPct: "5–8%" },
  { name: "Alternative Investments", weightPct: "7–10%" },
  { name: "Portfolio Management", weightPct: "8–12%" },
];

export function buildDemo(today = todayKey()): { profile: Profile; data: Dataset } {
  const rand = mulberry32(20260101);
  const now = new Date().toISOString();
  const rec = <T extends object>(o: T): T & BaseRecord => ({ id: newId(), createdAt: now, updatedAt: now, ...o });
  const ms = (title: string, done: boolean, dueDate: string | null = null): Milestone => ({
    id: newId(),
    title,
    done,
    dueDate,
  });
  const data = emptyDataset();

  /* Goals: a hierarchy from lifetime down to weekly. */
  const lifetime = rec<Omit<Goal, keyof BaseRecord>>({
    title: "Build a career at the intersection of finance and AI",
    description: "Become a recognised engineer who builds data and AI systems for financial services.",
    horizon: "lifetime",
    area: "career",
    priority: "high",
    status: "active",
    deadline: null,
    progress: 18,
    milestones: [],
    parentId: null,
  });
  const fiveYear = rec<Omit<Goal, keyof BaseRecord>>({
    title: "Work internationally in data / AI engineering",
    description: "Senior data or AI engineering role at an international company.",
    horizon: "five-year",
    area: "career",
    priority: "high",
    status: "active",
    deadline: shiftDay(today, 365 * 4),
    progress: 0,
    milestones: [
      ms("Portfolio of 3 production-grade AI/data projects", false),
      ms("Shortlist 15 target companies", true),
      ms("Complete a cloud data certification", false),
      ms("First international interview loop", false),
    ],
    parentId: lifetime.id,
  });
  const cfa = rec<Omit<Goal, keyof BaseRecord>>({
    title: "Pass CFA Level 1",
    description: "Structured prep across all ten topics with two full mock exams before the exam window.",
    horizon: "annual",
    area: "learning",
    priority: "high",
    status: "active",
    deadline: shiftDay(today, 200),
    progress: 0,
    milestones: [
      ms("Register for an exam window", true, shiftDay(today, -20)),
      ms("Finish Ethics + Quant readings", false, shiftDay(today, 25)),
      ms("Finish FSA + Corporate Issuers", false, shiftDay(today, 70)),
      ms("Finish remaining topics", false, shiftDay(today, 140)),
      ms("Two full mocks above 70%", false, shiftDay(today, 185)),
    ],
    parentId: lifetime.id,
  });
  const genai = rec<Omit<Goal, keyof BaseRecord>>({
    title: "Ship a GenAI portfolio project",
    description: "An LLM app over financial documents with evals, deployed publicly.",
    horizon: "quarterly",
    area: "career",
    priority: "high",
    status: "active",
    deadline: shiftDay(today, 60),
    progress: 0,
    milestones: [
      ms("Problem statement and dataset", true),
      ms("Retrieval pipeline working end to end", true),
      ms("Evaluation harness", false, shiftDay(today, 14)),
      ms("Deploy and write it up", false, shiftDay(today, 45)),
    ],
    parentId: fiveYear.id,
  });
  const ef = rec<Omit<Goal, keyof BaseRecord>>({
    title: "Build a 6-month emergency fund",
    description: "Sample goal: keep six months of expenses in a liquid fund.",
    horizon: "annual",
    area: "finance",
    priority: "medium",
    status: "active",
    deadline: shiftDay(today, 300),
    progress: 42,
    milestones: [],
    parentId: null,
  });
  const strength = rec<Omit<Goal, keyof BaseRecord>>({
    title: "Strength train 3× per week",
    description: "Consistency over intensity for this quarter.",
    horizon: "quarterly",
    area: "fitness",
    priority: "medium",
    status: "active",
    deadline: shiftDay(today, 75),
    progress: 55,
    milestones: [],
    parentId: null,
  });
  const ethics = rec<Omit<Goal, keyof BaseRecord>>({
    title: "Complete CFA Ethics readings",
    description: "Standards I–VII and the GIPS overview, with end-of-chapter questions.",
    horizon: "monthly",
    area: "learning",
    priority: "high",
    status: "active",
    deadline: shiftDay(today, 22),
    progress: 0,
    milestones: [
      ms("Code and Standards overview", true),
      ms("Standards I–III", true),
      ms("Standards IV–VII", false),
      ms("GIPS + 60 practice questions", false),
    ],
    parentId: cfa.id,
  });
  const weekStudy = rec<Omit<Goal, keyof BaseRecord>>({
    title: "Study 8 hours this week",
    description: "Hit the weekly CFA target without sacrificing sleep.",
    horizon: "weekly",
    area: "learning",
    priority: "medium",
    status: "active",
    deadline: shiftDay(today, 7 - ((weekdayOf(today) + 6) % 7) - 1),
    progress: 45,
    milestones: [],
    parentId: ethics.id,
  });
  data.goals = [lifetime, fiveYear, cfa, genai, ef, strength, ethics, weekStudy];

  /* Tasks */
  const t = (o: Partial<Task> & Pick<Task, "title">): Task =>
    rec({
      notes: "",
      status: "todo",
      priority: "medium",
      area: "personal",
      dueDate: today,
      estimateMin: 30,
      goalId: null,
      dependsOn: [],
      recurrence: "none",
      completedAt: null,
      scheduledStart: null,
      ...o,
    } as Omit<Task, keyof BaseRecord>) as Task;
  const evalTask = t({
    title: "Write evaluation set for the RAG project (30 questions)",
    area: "career",
    priority: "high",
    estimateMin: 90,
    goalId: genai.id,
  });
  data.tasks = [
    t({ title: "Read Standard IV: Duties to Employers", area: "learning", priority: "high", estimateMin: 60, goalId: ethics.id }),
    evalTask,
    t({ title: "Wire the eval harness into CI", area: "career", priority: "medium", estimateMin: 60, goalId: genai.id, dueDate: shiftDay(today, 2), dependsOn: [evalTask.id] }),
    t({ title: "Review last month's subscriptions", area: "finance", priority: "low", estimateMin: 20 }),
    t({ title: "Book physio follow-up", area: "fitness", priority: "medium", estimateMin: 10, dueDate: shiftDay(today, -1) }),
    t({ title: "Update CV with the data-platform migration project", area: "career", priority: "high", estimateMin: 45, dueDate: shiftDay(today, -2), goalId: fiveYear.id }),
    t({ title: "Weekly review and plan next week", area: "personal", priority: "medium", estimateMin: 30, recurrence: "weekly", dueDate: shiftDay(today, 3) }),
    t({ title: "Research data-engineering salary bands", area: "career", priority: "low", estimateMin: 40, dueDate: shiftDay(today, 4), goalId: fiveYear.id }),
    t({ title: "Grocery run for the week", area: "nutrition", priority: "low", estimateMin: 45, dueDate: shiftDay(today, 1) }),
    t({ title: "Quant: time value of money practice set", area: "learning", status: "done", completedAt: now, estimateMin: 45, goalId: cfa.id }),
    t({ title: "Morning standup prep", area: "career", status: "done", completedAt: now, estimateMin: 15 }),
  ];

  /* Habits + 35 days of logs, with realistic per-habit consistency. */
  const h = (name: string, area: Habit["area"], routine: Habit["routine"], schedule: number[], goalId: string | null = null) =>
    rec<Omit<Habit, keyof BaseRecord>>({ name, area, routine, schedule, targetPerDay: 1, archived: false, goalId });
  const all = [0, 1, 2, 3, 4, 5, 6];
  const habits: [Habit, number][] = [
    [h("Water on waking", "fitness", "morning", all), 0.9],
    [h("Plan the day (5 min)", "personal", "morning", [1, 2, 3, 4, 5]), 0.8],
    [h("CFA flashcards — 15 min", "learning", "evening", all, cfa.id), 0.7],
    [h("Read 20 pages", "personal", "anytime", all), 0.55],
    [h("8,000 steps", "fitness", "anytime", all), 0.6],
    [h("Screens off by 23:00", "habits", "evening", all), 0.4],
  ];
  data.habits = habits.map(([x]) => x);
  const logs: HabitLog[] = [];
  for (const day of lastNDays(35, shiftDay(today, -1))) {
    for (const [habit, p] of habits) {
      if (habit.schedule.includes(weekdayOf(day)) && rand() < p) logs.push(rec({ habitId: habit.id, date: day, count: 1 }));
    }
  }
  // A couple done already today.
  logs.push(rec({ habitId: habits[0]![0].id, date: today, count: 1 }));
  if (habits[1]![0].schedule.includes(weekdayOf(today))) logs.push(rec({ habitId: habits[1]![0].id, date: today, count: 1 }));
  data.habitLogs = logs;

  /* Focus + study sessions */
  for (const day of lastNDays(28, shiftDay(today, -1))) {
    const wd = weekdayOf(day);
    const work = wd > 0 && wd < 6;
    if (work) {
      const blocks = 2 + Math.floor(rand() * 3);
      for (let i = 0; i < blocks; i++)
        data.focusSessions.push(
          rec({ taskId: null, area: "career", startedAt: `${day}T0${9 + i}:00:00`, minutes: 25 + Math.floor(rand() * 4) * 15, label: "Deep work" }),
        );
    }
    if (rand() < (work ? 0.65 : 0.8)) {
      const topic = CFA_L1_TOPICS[Math.floor(rand() * 3)]!;
      data.studySessions.push(
        rec({ subject: `CFA L1 · ${topic.name}`, track: "cfa", date: day, minutes: work ? 45 + Math.floor(rand() * 4) * 15 : 90 + Math.floor(rand() * 4) * 15, notes: "" }),
      );
    }
    if (rand() < 0.25)
      data.studySessions.push(rec({ subject: "LLM evals & retrieval", track: "technical", date: day, minutes: 45, notes: "" }));
  }
  data.focusSessions.push(rec({ taskId: null, area: "career", startedAt: `${today}T09:30:00`, minutes: 50, label: "Deep work" }));

  const progress = [55, 30, 10, 0, 0, 0, 0, 0, 0, 0];
  data.cfaTopics = CFA_L1_TOPICS.map((topic, i) =>
    rec<Omit<CfaTopic, keyof BaseRecord>>({
      ...topic,
      progress: progress[i] ?? 0,
      lastReviewed: progress[i] ? shiftDay(today, -1 - i * 3) : null,
      confidence: progress[i] ? ((3 - Math.min(i, 2)) as 1 | 2 | 3) : null,
    }),
  );

  /* Finance — 3 months of SAMPLE transactions (round illustrative numbers). */
  const months = [2, 1, 0];
  for (const back of months) {
    const anchor = new Date();
    anchor.setDate(1);
    anchor.setMonth(anchor.getMonth() - back);
    const y = anchor.getFullYear();
    const m = String(anchor.getMonth() + 1).padStart(2, "0");
    const dayOf = (d: number) => `${y}-${m}-${String(d).padStart(2, "0")}`;
    const lastDay = back === 0 ? Number(today.slice(8, 10)) : 28;
    const add = (kind: "income" | "expense", amount: number, category: string, d: number, note: string, recurring = false) => {
      if (d <= lastDay) data.transactions.push(rec({ kind, amount, category, date: dayOf(d), note, recurring }));
    };
    add("income", 120000, "Salary", 1, "Sample salary credit", true);
    add("expense", 28000, "Rent", 2, "Sample rent", true);
    add("expense", 2400, "Utilities", 5, "Electricity + internet", true);
    add("expense", 1499, "Subscriptions", 7, "Streaming + cloud storage", true);
    add("expense", 2200, "Health", 3, "Gym membership", true);
    for (let w = 0; w < 4; w++) {
      add("expense", 2200 + Math.round(rand() * 1500), "Groceries", 4 + w * 7, "Weekly groceries");
      add("expense", 900 + Math.round(rand() * 2200), "Dining", 6 + w * 7, "Eating out");
      add("expense", 600 + Math.round(rand() * 700), "Transport", 3 + w * 7, "Commute");
    }
    add("expense", 3000 + Math.round(rand() * 6000), "Shopping", 18, "Sample purchase");
    add("expense", 15000, "Investments", 10, "Monthly SIP (sample)", true);
  }
  data.budgets = [
    ["Groceries", 12000],
    ["Dining", 8000],
    ["Transport", 4000],
    ["Shopping", 6000],
    ["Subscriptions", 2000],
  ].map(([category, monthlyLimit]) => rec({ category: category as string, monthlyLimit: monthlyLimit as number }));

  /* Fitness & body metrics */
  for (const day of lastNDays(28, shiftDay(today, -1))) {
    const wd = weekdayOf(day);
    if ([1, 3, 5].includes(wd) && rand() < 0.85)
      data.workouts.push(rec({ date: day, type: "strength", title: ["Upper body", "Lower body", "Full body"][wd % 3]!, minutes: 50, intensity: 3 }));
    if ([2, 6].includes(wd) && rand() < 0.6)
      data.workouts.push(rec({ date: day, type: "cardio", title: "Zone 2 run", minutes: 35, intensity: 2 }));
    data.bodyMetrics.push(
      rec({
        date: day,
        weightKg: null,
        sleepHours: Math.round((6.2 + rand() * 1.8) * 10) / 10,
        restingHr: null,
        steps: Math.round(4500 + rand() * 7000),
      }),
    );
  }

  /* Nutrition — today so far */
  data.meals = [
    rec({ date: today, slot: "breakfast", name: "Oats, banana, whey", calories: 480, proteinG: 32, carbsG: 68, fatG: 9 }),
    rec({ date: today, slot: "lunch", name: "Dal, rice, sabzi, curd", calories: 690, proteinG: 26, carbsG: 102, fatG: 18 }),
    rec({ date: shiftDay(today, -1), slot: "dinner", name: "Paneer tikka, roti, salad", calories: 640, proteinG: 34, carbsG: 52, fatG: 30 }),
  ];
  data.waterLogs = [rec({ date: today, ml: 1250 })];

  /* Career */
  data.skills = (
    [
      ["Python", "software", 4, 5],
      ["SQL", "data", 4, 5],
      ["Apache Spark", "data", 3, 4],
      ["AWS", "cloud", 3, 4],
      ["Data modelling", "data", 3, 4],
      ["LLM applications", "ai", 2, 4],
      ["ML fundamentals", "ai", 2, 4],
      ["Financial analysis", "finance", 1, 3],
      ["System design", "software", 3, 4],
    ] as const
  ).map(([name, category, level, target]) => rec({ name, category, level, target }));
  data.jobApplications = [
    rec({ company: "Example Bank", role: "Data Engineer II", country: "Remote", stage: "researching", appliedOn: null, link: "" }),
    rec({ company: "Sample Fintech Ltd", role: "ML Platform Engineer", country: "Abroad", stage: "applied", appliedOn: shiftDay(today, -9), link: "" }),
  ];

  data.lifeEvents = [
    rec({ title: "Weekly review", date: shiftDay(today, 3), kind: "reminder" }),
    rec({ title: "Sample: friend's birthday", date: shiftDay(today, 6), kind: "birthday" }),
    rec({ title: "Sample: weekend trip — Coorg", date: shiftDay(today, 18), kind: "trip" }),
  ];

  const profile = baseProfile({
    displayName: "",
    workHours: { start: "09:30", end: "18:30", days: [1, 2, 3, 4, 5] },
    wakeTime: "06:45",
    sleepTime: "23:15",
    cfaWeeklyHours: 8,
    onboardedAt: now,
  });

  return { profile, data };
}
