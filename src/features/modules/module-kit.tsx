import type { ReactNode } from "react";
import { CircleCheck, CircleDashed, Eye, Hourglass } from "lucide-react";
import { useLocation } from "react-router-dom";
import { PageHeader } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { navFor } from "@/app/nav";

export interface RoadmapItem {
  label: string;
  done: boolean;
}

/** Header + honest status for modules that are not fully interactive yet. */
export function ModuleHeader({ description }: { description: string }) {
  const { pathname } = useLocation();
  const nav = navFor(pathname);
  if (!nav) return null;
  return (
    <PageHeader
      title={nav.label}
      description={description}
      eyebrow={
        nav.status === "preview" ? (
          <Badge variant="accent">
            <Eye /> Read-only view · editing arrives in Phase {nav.phase}
          </Badge>
        ) : nav.status === "planned" ? (
          <Badge variant="outline">
            <Hourglass /> Planned for Phase {nav.phase}
          </Badge>
        ) : undefined
      }
    />
  );
}

export function Roadmap({ items, note }: { items: RoadmapItem[]; note?: ReactNode }) {
  const done = items.filter((i) => i.done).length;
  return (
    <Card>
      <CardHeader title="Module roadmap" description={`${done} of ${items.length} capabilities in place`} />
      <CardContent>
        <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {items.map((i) => (
            <li key={i.label} className="flex items-center gap-2 text-[13px]">
              {i.done ? <CircleCheck className="size-3.5 shrink-0 text-status-good" aria-label="Done" /> : <CircleDashed className="size-3.5 shrink-0 text-subtle-foreground" aria-label="Not yet" />}
              <span className={i.done ? "" : "text-muted-foreground"}>{i.label}</span>
            </li>
          ))}
        </ul>
        {note && <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">{note}</p>}
      </CardContent>
    </Card>
  );
}
