import type { Budget, Transaction } from "@/types/domain";

/** Categories that move money into savings/investments rather than consuming it. */
export const SAVINGS_CATEGORIES = new Set(["Investments", "Savings"]);

export interface MonthSummary {
  month: string;
  income: number;
  spending: number;
  invested: number;
  net: number;
  savingsRate: number | null;
  byCategory: { category: string; amount: number }[];
}

export function monthSummary(txns: Transaction[], month: string): MonthSummary {
  const inMonth = txns.filter((t) => t.date.startsWith(month));
  const income = inMonth.filter((t) => t.kind === "income").reduce((s, t) => s + t.amount, 0);
  const expenses = inMonth.filter((t) => t.kind === "expense");
  const invested = expenses.filter((t) => SAVINGS_CATEGORIES.has(t.category)).reduce((s, t) => s + t.amount, 0);
  const spending = expenses.filter((t) => !SAVINGS_CATEGORIES.has(t.category)).reduce((s, t) => s + t.amount, 0);
  const cats = new Map<string, number>();
  for (const t of expenses) if (!SAVINGS_CATEGORIES.has(t.category)) cats.set(t.category, (cats.get(t.category) ?? 0) + t.amount);
  return {
    month,
    income,
    spending,
    invested,
    net: income - spending - invested,
    savingsRate: income > 0 ? Math.round(((income - spending) / income) * 100) : null,
    byCategory: [...cats].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount),
  };
}

export function budgetStatus(budgets: Budget[], summary: MonthSummary) {
  return budgets.map((b) => {
    const spent = summary.byCategory.find((c) => c.category === b.category)?.amount ?? 0;
    return { ...b, spent, pct: b.monthlyLimit > 0 ? Math.round((spent / b.monthlyLimit) * 100) : 0 };
  });
}
