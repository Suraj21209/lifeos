import { lazy } from "react";
import { createHashRouter, Link } from "react-router-dom";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { OnboardingPage, WelcomePage } from "@/features/onboarding/onboarding";

// Route-level code splitting keeps the first load small.
const Dashboard = lazy(() => import("@/features/dashboard/dashboard-page"));
const Tasks = lazy(() => import("@/features/tasks/tasks-page"));
const Habits = lazy(() => import("@/features/habits/habits-page"));
const Goals = lazy(() => import("@/features/goals/goals-page"));
const Focus = lazy(() => import("@/features/focus/focus-page"));
const Settings = lazy(() => import("@/features/settings/settings-page"));
const life = () => import("@/features/modules/life-modules");
const planned = () => import("@/features/modules/planned-modules");
const Career = lazy(() => life().then((m) => ({ default: m.CareerPage })));
const Learning = lazy(() => life().then((m) => ({ default: m.LearningPage })));
const Finance = lazy(() => life().then((m) => ({ default: m.FinancePage })));
const Fitness = lazy(() => life().then((m) => ({ default: m.FitnessPage })));
const Nutrition = lazy(() => life().then((m) => ({ default: m.NutritionPage })));
const Lifestyle = lazy(() => life().then((m) => ({ default: m.LifestylePage })));
const Planner = lazy(() => planned().then((m) => ({ default: m.PlannerPage })));
const Assistant = lazy(() => planned().then((m) => ({ default: m.AssistantPage })));
const Analytics = lazy(() => planned().then((m) => ({ default: m.AnalyticsPage })));

function NotFound() {
  return (
    <div className="grid place-items-center py-24 text-center">
      <p className="text-5xl font-semibold tracking-tight text-muted-foreground">404</p>
      <p className="mt-2 text-sm text-muted-foreground">That page doesn't exist.</p>
      <Button asChild className="mt-6" size="sm">
        <Link to="/">Back to dashboard</Link>
      </Button>
    </div>
  );
}

function RouteError() {
  return (
    <div className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <p className="text-lg font-semibold">Something broke on this page.</p>
        <p className="mt-1 text-sm text-muted-foreground">Your data is safe in local storage. Reload, or go back to the dashboard.</p>
        <div className="mt-5 flex justify-center gap-2">
          <Button size="sm" onClick={() => location.reload()}>
            Reload
          </Button>
          <Button size="sm" variant="secondary" asChild>
            <a href="#/">Dashboard</a>
          </Button>
        </div>
      </div>
    </div>
  );
}

// Hash routing so deep links work on GitHub Pages without server rewrites.
export const router = createHashRouter([
  { path: "/welcome", element: <WelcomePage />, errorElement: <RouteError /> },
  { path: "/onboarding", element: <OnboardingPage />, errorElement: <RouteError /> },
  {
    path: "/",
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "tasks", element: <Tasks /> },
      { path: "habits", element: <Habits /> },
      { path: "goals", element: <Goals /> },
      { path: "focus", element: <Focus /> },
      { path: "career", element: <Career /> },
      { path: "learning", element: <Learning /> },
      { path: "finance", element: <Finance /> },
      { path: "fitness", element: <Fitness /> },
      { path: "nutrition", element: <Nutrition /> },
      { path: "lifestyle", element: <Lifestyle /> },
      { path: "planner", element: <Planner /> },
      { path: "assistant", element: <Assistant /> },
      { path: "analytics", element: <Analytics /> },
      { path: "settings", element: <Settings /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);
