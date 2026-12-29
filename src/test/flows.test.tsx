import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { ReactNode } from "react";
import { setPrefs } from "@/lib/prefs";
import { TooltipProvider } from "@/components/ui/menu";
import { adapterFor } from "@/lib/data/registry";
import TasksPage from "@/features/tasks/tasks-page";
import HabitsPage from "@/features/habits/habits-page";
import { OnboardingPage } from "@/features/onboarding/onboarding";
import DashboardPage from "@/features/dashboard/dashboard-page";

// jsdom lacks these browser APIs that Radix / Recharts touch.
class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as unknown as { ResizeObserver: typeof RO }).ResizeObserver = RO;
window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as never;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;

function renderAt(path: string, routes: { path: string; element: ReactNode }[]) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <TooltipProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            {routes.map((r) => (
              <Route key={r.path} path={r.path} element={r.element} />
            ))}
          </Routes>
        </MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  localStorage.clear();
  await adapterFor("personal").clear();
  await adapterFor("demo").clear();
  setPrefs({ workspace: "personal" });
});

describe("tasks flow", () => {
  it("quick-adds a task, completes it, and shows it under Done", async () => {
    renderAt("/tasks", [{ path: "/tasks", element: <TasksPage /> }]);
    const input = await screen.findByLabelText("Quick add task");
    fireEvent.change(input, { target: { value: "Draft CFA study plan" } });
    fireEvent.submit(input.closest("form")!);
    expect(await screen.findByText("Draft CFA study plan")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: /Complete "Draft CFA study plan"/ }));
    await waitFor(async () => expect((await adapterFor("personal").list("tasks"))[0]!.status).toBe("done"));
  });

  it("creates the next occurrence when a recurring task is completed", async () => {
    const a = adapterFor("personal");
    const today = new Date();
    const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    await a.create("tasks", { title: "Weekly review", notes: "", status: "todo", priority: "medium", area: "personal", dueDate: key, estimateMin: 30, goalId: null, dependsOn: [], recurrence: "weekly", completedAt: null, scheduledStart: null });
    renderAt("/tasks", [{ path: "/tasks", element: <TasksPage /> }]);
    fireEvent.click(await screen.findByRole("checkbox", { name: /Complete "Weekly review"/ }));
    await waitFor(async () => {
      const all = await a.list("tasks");
      expect(all).toHaveLength(2);
      expect(all.filter((t) => t.status === "todo")[0]!.dueDate! > key).toBe(true);
    });
  });
});

describe("habits flow", () => {
  it("checks in a habit for today and back out again", async () => {
    const a = adapterFor("personal");
    await a.create("habits", { name: "Stretch", area: "fitness", routine: "morning", schedule: [0, 1, 2, 3, 4, 5, 6], targetPerDay: 1, archived: false, goalId: null });
    renderAt("/habits", [{ path: "/habits", element: <HabitsPage /> }]);
    await screen.findByText("Stretch");
    const cells = screen.getAllByRole("button", { pressed: false }).filter((b) => b.getAttribute("aria-label")?.includes("not done"));
    const todayCell = cells.at(-1)!;
    fireEvent.click(todayCell);
    await waitFor(async () => expect(await a.list("habitLogs")).toHaveLength(1));
    fireEvent.click(screen.getAllByRole("button", { pressed: true }).at(-1)!);
    await waitFor(async () => expect(await a.list("habitLogs")).toHaveLength(0));
  });
});

describe("onboarding", () => {
  it("requires a name, then saves the profile without inventing unknowns", async () => {
    renderAt("/onboarding", [
      { path: "/onboarding", element: <OnboardingPage /> },
      { path: "/", element: <p>home</p> },
    ]);
    fireEvent.click(screen.getByRole("button", { name: /Continue/ }));
    expect(await screen.findByText("What should LIFEOS call you?")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Asha" } });
    for (let i = 0; i < 4; i++) {
      fireEvent.click(screen.getByRole("button", { name: /Continue/ }));
      await screen.findByText(`Step ${i + 2} of 5`);
    }
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Finish setup/ }));
    });
    await screen.findByText("home");

    const profile = await adapterFor("personal").getProfile();
    expect(profile?.displayName).toBe("Asha");
    expect(profile?.employer).toBeNull();
    expect(profile?.location).toBe("");
    expect(profile?.monthlyIncome).toBeNull();
    expect(profile?.weightKg).toBeNull();
    expect(profile?.cfaWeeklyHours).toBeNull();
    const goals = await adapterFor("personal").list("goals");
    expect(goals.map((g) => g.title)).toContain("Pass CFA Level 1");
    expect(await adapterFor("personal").list("cfaTopics")).toHaveLength(10);
  });
});

describe("dashboard", () => {
  it("renders the demo workspace without crashing and shows the rule-based briefing", async () => {
    setPrefs({ workspace: "demo" });
    renderAt("/", [{ path: "/", element: <DashboardPage /> }]);
    expect(await screen.findByText("Daily briefing")).toBeInTheDocument();
    expect(screen.getByText("Productivity score")).toBeInTheDocument();
    expect(screen.getByText(/Rule-based/)).toBeInTheDocument();
  });

  it("shows honest empty states for a brand-new personal workspace", async () => {
    renderAt("/", [{ path: "/", element: <DashboardPage /> }]);
    expect(await screen.findByText("Nothing due today")).toBeInTheDocument();
    expect(screen.getByText("No habits yet")).toBeInTheDocument();
    expect(screen.getByText("No transactions yet")).toBeInTheDocument();
  });
});
