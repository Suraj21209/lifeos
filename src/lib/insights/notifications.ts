import type { AppNotification } from "@/types/domain";
import { daysBetween, formatDay } from "@/lib/dates";
import { budgetStatus, monthSummary } from "./finance";
import { doneOn, isScheduled } from "./habits";
import { isOverdue } from "./tasks";
import type { Snapshot } from "./snapshot";

/** Notifications derived from data (no push service yet). IDs are stable per day so dismissals stick. */
export function deriveNotifications(s: Snapshot): AppNotification[] {
  const { today, data, hour } = s;
  const out: AppNotification[] = [];

  const overdue = data.tasks.filter((t) => isOverdue(t, today));
  if (overdue.length)
    out.push({
      id: `overdue:${today}:${overdue.length}`,
      title: `${overdue.length} overdue task${overdue.length > 1 ? "s" : ""}`,
      body: overdue.slice(0, 2).map((t) => t.title).join(" · "),
      tone: "critical",
      href: "/tasks",
    });

  for (const b of budgetStatus(data.budgets, monthSummary(data.transactions, today.slice(0, 7)))) {
    if (b.pct >= 100)
      out.push({ id: `budget:${today.slice(0, 7)}:${b.category}`, title: `${b.category} budget exceeded`, body: `${b.pct}% of this month's limit used.`, tone: "warning", href: "/finance" });
  }

  if (hour >= 18) {
    const pending = data.habits.filter((h) => !h.archived && isScheduled(h, today) && !doneOn(h, data.habitLogs, today));
    if (pending.length)
      out.push({ id: `habits:${today}`, title: `${pending.length} habit${pending.length > 1 ? "s" : ""} left today`, body: pending.map((h) => h.name).join(" · "), tone: "info", href: "/habits" });
  }

  for (const e of data.lifeEvents) {
    const d = daysBetween(today, e.date);
    if (d >= 0 && d <= 3)
      out.push({ id: `event:${e.id}`, title: e.title, body: d === 0 ? "Today" : `${formatDay(e.date, "EEEE d MMM")} · in ${d} day${d > 1 ? "s" : ""}`, tone: "info", href: "/lifestyle" });
  }

  return out;
}
