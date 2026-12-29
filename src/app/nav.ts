import {
  Apple,
  Briefcase,
  CalendarClock,
  ChartLine,
  GraduationCap,
  HeartPulse,
  LayoutDashboard,
  ListTodo,
  Plane,
  Repeat,
  Sparkles,
  Target,
  Timer,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/**
 * live     — fully interactive and persisted
 * preview  — reads real stored data, editing arrives in its phase
 * planned  — not built yet; the page says so plainly
 */
export type ModuleStatus = "live" | "preview" | "planned";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  status: ModuleStatus;
  phase: number;
  keywords: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  {
    label: "Command",
    items: [
      { label: "Dashboard", path: "/", icon: LayoutDashboard, status: "live", phase: 1, keywords: "home overview today briefing" },
      { label: "Daily planner", path: "/planner", icon: CalendarClock, status: "planned", phase: 4, keywords: "schedule plan day time block" },
      { label: "Assistant", path: "/assistant", icon: Sparkles, status: "planned", phase: 4, keywords: "ai chat claude review" },
    ],
  },
  {
    label: "Execute",
    items: [
      { label: "Tasks", path: "/tasks", icon: ListTodo, status: "live", phase: 2, keywords: "todo to-do priorities" },
      { label: "Habits", path: "/habits", icon: Repeat, status: "live", phase: 2, keywords: "routine streak morning evening" },
      { label: "Goals", path: "/goals", icon: Target, status: "live", phase: 2, keywords: "milestones objectives okr" },
      { label: "Focus", path: "/focus", icon: Timer, status: "live", phase: 2, keywords: "pomodoro timer deep work" },
    ],
  },
  {
    label: "Life areas",
    items: [
      { label: "Career", path: "/career", icon: Briefcase, status: "preview", phase: 3, keywords: "job skills interview salary singapore" },
      { label: "Learning", path: "/learning", icon: GraduationCap, status: "preview", phase: 3, keywords: "cfa study course certification" },
      { label: "Finance", path: "/finance", icon: Wallet, status: "preview", phase: 3, keywords: "money budget expenses savings inr" },
      { label: "Fitness", path: "/fitness", icon: HeartPulse, status: "preview", phase: 3, keywords: "workout health sleep weight steps" },
      { label: "Nutrition", path: "/nutrition", icon: Apple, status: "preview", phase: 3, keywords: "diet meals calories protein water" },
      { label: "Lifestyle", path: "/lifestyle", icon: Plane, status: "preview", phase: 3, keywords: "travel trips bucket list dates" },
    ],
  },
  {
    label: "Insight",
    items: [{ label: "Analytics", path: "/analytics", icon: ChartLine, status: "planned", phase: 4, keywords: "progress trends review stats" }],
  },
];

export const ALL_NAV = NAV.flatMap((g) => g.items);
export const navFor = (path: string) => ALL_NAV.find((n) => n.path === path);
