import { daysBetween, formatDay, shiftDay, weekDays } from "@/lib/dates";
import { money } from "@/lib/format";
import { budgetStatus, monthSummary } from "./finance";
import { currentStreak, doneOn, isScheduled } from "./habits";
import { neglectedGoals } from "./goals";
import { isOverdue, topPriorities } from "./tasks";
import type { Snapshot } from "./snapshot";

export type BriefingKind = "priority" | "warning" | "habit" | "learning" | "finance" | "health" | "goal" | "calendar";

export interface BriefingItem {
  kind: BriefingKind;
  text: string;
  href: string;
}

/**
 * Deterministic daily briefing built only from stored records.
 * Each line states a fact from the data; nothing is estimated or invented.
 * The AI assistant (Phase 4) can narrate on top of these same facts.
 */
export function buildBriefing(s: Snapshot, now = Date.now()): BriefingItem[] {
  const { today, data, profile } = s;
  const out: BriefingItem[] = [];

  const top = topPriorities(data.tasks, today, 1)[0];
  if (top) out.push({ kind: "priority", text: `Start with “${top.title}” — your highest-priority open task.`, href: "/tasks" });

  const overdue = data.tasks.filter((t) => isOverdue(t, today));
  if (overdue.length) {
    const oldest = overdue.reduce((a, b) => ((a.dueDate ?? "") < (b.dueDate ?? "") ? a : b));
    out.push({
      kind: "warning",
      text: `${overdue.length} overdue task${overdue.length > 1 ? "s" : ""}. Oldest: “${oldest.title}” (due ${formatDay(oldest.dueDate!)}). Reschedule or drop it.`,
      href: "/tasks",
    });
  }

  const pending = data.habits.filter((h) => !h.archived && isScheduled(h, today) && !doneOn(h, data.habitLogs, today));
  if (pending.length) {
    const atRisk = pending
      .map((h) => ({ h, streak: currentStreak(h, data.habitLogs, today) }))
      .sort((a, b) => b.streak - a.streak)[0];
    out.push({
      kind: "habit",
      text:
        atRisk && atRisk.streak >= 3
          ? `${pending.length} habit${pending.length > 1 ? "s" : ""} left today — keep the ${atRisk.streak}-day “${atRisk.h.name}” streak alive.`
          : `${pending.length} habit${pending.length > 1 ? "s" : ""} still to check in today.`,
      href: "/habits",
    });
  }

  if (profile?.cfaWeeklyHours) {
    const week = weekDays(today);
    const mins = data.studySessions.filter((x) => week.includes(x.date) && x.track === "cfa").reduce((a, x) => a + x.minutes, 0);
    const target = profile.cfaWeeklyHours * 60;
    const daysLeft = week.filter((d) => d >= today).length;
    const remaining = Math.max(0, target - mins);
    out.push({
      kind: "learning",
      text:
        remaining === 0
          ? `CFA target met this week: ${(mins / 60).toFixed(1)}h of ${profile.cfaWeeklyHours}h.`
          : `CFA: ${(mins / 60).toFixed(1)}h of ${profile.cfaWeeklyHours}h this week — about ${Math.ceil(remaining / daysLeft)} min/day for the remaining ${daysLeft} day${daysLeft > 1 ? "s" : ""}.`,
      href: "/learning",
    });
  }

  const month = today.slice(0, 7);
  const over = budgetStatus(data.budgets, monthSummary(data.transactions, month)).filter((b) => b.pct >= 85);
  if (over.length) {
    const worst = over.sort((a, b) => b.pct - a.pct)[0]!;
    out.push({
      kind: "finance",
      text: `${worst.category} budget at ${worst.pct}% (${money(worst.spent)} of ${money(worst.monthlyLimit)}) with ${daysBetween(today, shiftDay(`${month}-01`, 31).slice(0, 7) + "-01")} days left in the month.`,
      href: "/finance",
    });
  }

  const sleep = data.bodyMetrics.filter((m) => m.sleepHours != null && daysBetween(m.date, today) <= 7 && m.date < today);
  if (sleep.length >= 3) {
    const avg = sleep.reduce((a, m) => a + (m.sleepHours ?? 0), 0) / sleep.length;
    if (avg < 7)
      out.push({ kind: "health", text: `Sleep averaged ${avg.toFixed(1)}h over the last ${sleep.length} logged nights — below 7h. Protect tonight's wind-down.`, href: "/fitness" });
  }

  const neglected = neglectedGoals(data.goals, data.tasks, 14, now)[0];
  if (neglected) out.push({ kind: "goal", text: `“${neglected.title}” has no open tasks. Add one next step.`, href: "/goals" });

  const soon = data.lifeEvents.filter((e) => e.date >= today && daysBetween(today, e.date) <= 7).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (soon) out.push({ kind: "calendar", text: `Coming up: ${soon.title} on ${formatDay(soon.date, "EEE d MMM")}.`, href: "/lifestyle" });

  return out;
}
