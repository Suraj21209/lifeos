import { useSyncExternalStore } from "react";

export type Theme = "dark" | "light" | "system";
export type Workspace = "demo" | "personal";

/** Which signals count toward the daily productivity score, and how much. */
export interface ScoreWeights {
  tasks: number;
  habits: number;
  focus: number;
  learning: number;
  fitness: number;
}

export interface Prefs {
  theme: Theme;
  sidebarCollapsed: boolean;
  workspace: Workspace | null;
  scoreWeights: ScoreWeights;
  focusTargetMin: number;
  pomodoro: { workMin: number; breakMin: number };
  dismissedNotifications: string[];
}

export const DEFAULT_WEIGHTS: ScoreWeights = { tasks: 35, habits: 25, focus: 20, learning: 10, fitness: 10 };

const DEFAULTS: Prefs = {
  theme: "dark",
  sidebarCollapsed: false,
  workspace: null,
  scoreWeights: DEFAULT_WEIGHTS,
  focusTargetMin: 180,
  pomodoro: { workMin: 25, breakMin: 5 },
  dismissedNotifications: [],
};

const KEY = "lifeos:prefs";
const listeners = new Set<() => void>();

function load(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Prefs>) } : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

let current: Prefs = typeof localStorage === "undefined" ? DEFAULTS : load();

export function getPrefs(): Prefs {
  return current;
}

export function setPrefs(patch: Partial<Prefs> | ((p: Prefs) => Partial<Prefs>)) {
  const delta = typeof patch === "function" ? patch(current) : patch;
  current = { ...current, ...delta };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* storage unavailable: keep in memory */
  }
  if ("theme" in delta) applyTheme(current.theme);
  listeners.forEach((l) => l());
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getPrefs,
    getPrefs,
  );
}

export function applyTheme(theme: Theme) {
  const dark =
    theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0a0a0c" : "#f6f6f7");
}
