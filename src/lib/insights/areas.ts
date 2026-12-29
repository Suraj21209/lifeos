import type { LifeArea } from "@/types/domain";

/** Fixed identity color per life area — follows the entity, never its rank. */
export const AREA_META: Record<LifeArea, { label: string; color: string }> = {
  career: { label: "Career", color: "var(--series-1)" },
  learning: { label: "Learning", color: "var(--series-7)" },
  finance: { label: "Finance", color: "var(--series-3)" },
  fitness: { label: "Fitness", color: "var(--series-2)" },
  nutrition: { label: "Nutrition", color: "var(--series-4)" },
  habits: { label: "Habits", color: "var(--series-5)" },
  lifestyle: { label: "Lifestyle", color: "var(--series-6)" },
  personal: { label: "Personal", color: "var(--series-8)" },
};

export const PRIORITY_RANK = { urgent: 0, high: 1, medium: 2, low: 3 } as const;
