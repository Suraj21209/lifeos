import { Suspense } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { FlaskConical } from "lucide-react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { CommandPalette } from "./command-palette";
import { QuickAddHost } from "./quick-add";
import { usePrefs } from "@/lib/prefs";
import { Skeleton } from "@/components/ui/feedback";

function DemoBanner() {
  return (
    <div className="flex items-center gap-2 border-b border-status-warning/20 bg-status-warning/[0.07] px-4 py-1.5 text-xs text-warning md:px-6">
      <FlaskConical className="size-3.5 shrink-0" />
      <span className="truncate">
        <strong className="font-semibold">Demo workspace.</strong> Every number here is sample data, not your information.
      </span>
      <Link to="/welcome" className="ml-auto shrink-0 font-semibold underline-offset-2 hover:underline">
        Set up my LIFEOS →
      </Link>
    </div>
  );
}

export function PageFallback() {
  return (
    <div className="space-y-4 p-6">
      <Skeleton className="h-8 w-56" />
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    </div>
  );
}

export function AppShell() {
  const { workspace } = usePrefs();
  const { pathname } = useLocation();
  if (workspace === null) return <Navigate to="/welcome" replace state={{ from: pathname }} />;

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        {workspace === "demo" && <DemoBanner />}
        <Topbar />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 md:px-6 lg:px-8">
          <Suspense fallback={<PageFallback />}>
            <div key={pathname} className="animate-slide-up">
              <Outlet />
            </div>
          </Suspense>
        </main>
      </div>
      <CommandPalette />
      <QuickAddHost />
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1.5">{eyebrow}</div>}
        <h1 className="text-2xl font-semibold tracking-[-0.025em]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
